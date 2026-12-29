import os
import tempfile

# Use isolated temp SQLite database before importing app/database
_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"

from fastapi.testclient import TestClient  # noqa: E402
from main import app  # noqa: E402

client = TestClient(app)


def test_root_and_health():
    r_root = client.get("/")
    assert r_root.status_code == 200
    assert "Customer Support Chatbot API" in r_root.json()["message"]

    r_health = client.get("/health")
    assert r_health.status_code == 200
    assert r_health.json()["status"] == "ok"


def test_user_auth_ticket_rbac_and_chat_flow():
    # Register standard user
    reg = client.post(
        "/api/auth/register",
        json={
            "email": "pytest_user@example.com",
            "password": "Password123!",
            "full_name": "Pytest Customer",
        },
    )
    assert reg.status_code == 200
    assert reg.json()["role"] == "user"

    # Reset password and sign in
    reset = client.post(
        "/api/auth/reset-password",
        json={"email": "pytest_user@example.com", "new_password": "NewPassword123!"},
    )
    assert reset.status_code == 200

    login_user = client.post(
        "/api/auth/login",
        data={"username": "pytest_user@example.com", "password": "NewPassword123!"},
    )
    assert login_user.status_code == 200
    user_token = login_user.json()["access_token"]
    user_headers = {"Authorization": f"Bearer {user_token}"}

    # Create ticket as standard user
    t_res = client.post(
        "/api/tickets/",
        json={"title": "CI Order Inquiry", "description": "Testing automated ticket lifecycle"},
        headers=user_headers,
    )
    assert t_res.status_code == 200
    ticket_id = t_res.json()["id"]

    # Non-admin must be blocked from admin status update (RBAC)
    forbidden = client.patch(
        f"/api/tickets/{ticket_id}/status",
        json={"status": "in_progress"},
        headers=user_headers,
    )
    assert forbidden.status_code == 403

    # Sign in as seeded admin and update ticket status + generate AI draft
    login_admin = client.post(
        "/api/auth/login",
        data={"username": "admin@example.com", "password": "admin123"},
    )
    assert login_admin.status_code == 200
    admin_headers = {"Authorization": f"Bearer {login_admin.json()['access_token']}"}

    status_up = client.patch(
        f"/api/tickets/{ticket_id}/status",
        json={"status": "in_progress"},
        headers=admin_headers,
    )
    assert status_up.status_code == 200
    assert status_up.json()["status"] == "in_progress"

    draft_res = client.post(
        f"/api/tickets/{ticket_id}/suggest-reply",
        headers=admin_headers,
    )
    assert draft_res.status_code == 200
    assert len(draft_res.json()["draft"]) > 10

    # Test chatbot FAQ response
    chat_res = client.post(
        "/api/chat/message",
        json={"message": "What is your refund policy?"},
        headers=user_headers,
    )
    assert chat_res.status_code == 200
    assert len(chat_res.json()) == 2
    assert chat_res.json()[1]["is_bot_response"] is True
