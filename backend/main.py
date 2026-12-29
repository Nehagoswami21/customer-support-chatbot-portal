from fastapi import FastAPI, Request, WebSocket, WebSocketDisconnect
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from app.core.database import engine, Base, SessionLocal
from app.routers import auth, tickets, chat
from app.services.websocket_manager import ConnectionManager
from app.models.models import User, UserRole
from app.core.security import get_password_hash
import os
import json

# Create tables and initialize database
Base.metadata.create_all(bind=engine)

# Create default admin user if it doesn't exist
db = SessionLocal()
try:
    admin_user = db.query(User).filter(User.email == "admin@example.com").first()
    if not admin_user:
        admin_user = User(
            email="admin@example.com",
            hashed_password=get_password_hash("admin123"),
            full_name="System Administrator",
            role=UserRole.ADMIN,
            is_active=True
        )
        db.add(admin_user)
        db.commit()
        print("✅ Default admin user created: admin@example.com / admin123")
except Exception as e:
    print(f"Error creating admin user: {e}")
    db.rollback()
finally:
    db.close()

app = FastAPI(title="Customer Support Chatbot API", version="1.0.0")


@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    origin = request.headers.get("origin", "")
    headers = {}
    if origin in default_origins or origin in extra_origins:
        headers["Access-Control-Allow-Origin"] = origin
        headers["Access-Control-Allow-Credentials"] = "true"
    return JSONResponse(
        status_code=500,
        content={"detail": f"{type(exc).__name__}: {str(exc)}"},
        headers=headers,
    )

# CORS middleware
default_origins = [
    "http://localhost:3000",
    "https://customer-support-chatbot-portal.vercel.app",
]
extra_origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(dict.fromkeys(default_origins + extra_origins)),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(tickets.router, prefix="/api/tickets", tags=["tickets"])
app.include_router(chat.router, prefix="/api/chat", tags=["chat"])

# WebSocket manager
manager = ConnectionManager()

@app.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: int):
    await manager.connect(websocket, user_id)
    try:
        while True:
            data = await websocket.receive_text()
            message_data = json.loads(data)
            
            # Broadcast to admin if user message
            if message_data.get("type") == "user_message":
                await manager.broadcast_to_admins(message_data)
            # Send to specific user if admin message
            elif message_data.get("type") == "admin_message":
                target_user = message_data.get("target_user_id")
                if target_user:
                    await manager.send_personal_message(message_data, target_user)
                    
    except WebSocketDisconnect:
        manager.disconnect(user_id)

@app.get("/health")
async def health():
    return {"status": "ok", "service": "customer-support-portal"}


@app.get("/")
async def root():
    return {"message": "Customer Support Chatbot API"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)