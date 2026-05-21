# 🎧 Customer Support Chatbot Portal

> A production-ready customer support platform with AI-powered FAQ responses, real-time WebSocket chat, and a full ticket management system.

![FastAPI](https://img.shields.io/badge/FastAPI-0.104-green?logo=fastapi) ![React](https://img.shields.io/badge/React-18-61DAFB?logo=react) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-336791?logo=postgresql) ![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker) ![WebSocket](https://img.shields.io/badge/WebSocket-Real--time-orange)

---

## 💡 What This Solves

Support teams waste hours answering the same questions. This portal uses OpenAI to handle common queries automatically, escalates complex issues to human agents via a ticket system, and gives admins a full dashboard to monitor everything in real time.

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🤖 AI Chatbot | OpenAI-powered FAQ responses with fallback to human agents |
| ⚡ Real-time Chat | WebSocket-based live messaging |
| 🎫 Ticket System | Create, track, and resolve support tickets |
| 👤 Auth | JWT-based login for customers and admins |
| 🛡️ Admin Panel | Monitor all conversations and tickets |
| 🐳 Docker Ready | One command deployment |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Python, FastAPI, SQLAlchemy, WebSockets |
| Frontend | React 18, Tailwind CSS |
| Database | PostgreSQL |
| AI | OpenAI API |
| Auth | JWT (python-jose) |
| DevOps | Docker, Docker Compose |

---

## 📁 Project Structure

```
customer-support-chatbot-portal/
├── backend/
│   ├── app/
│   │   ├── core/
│   │   │   ├── database.py         # SQLAlchemy setup
│   │   │   └── security.py         # JWT auth
│   │   ├── models/models.py        # DB models
│   │   ├── routers/
│   │   │   ├── auth.py             # Login/register
│   │   │   ├── chat.py             # WebSocket chat
│   │   │   └── tickets.py          # Ticket CRUD
│   │   └── services/
│   │       ├── chatbot_service.py  # OpenAI integration
│   │       └── websocket_manager.py
│   ├── main.py
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── pages/
│       │   ├── Chat.js             # Real-time chat UI
│       │   ├── Tickets.js          # Ticket management
│       │   ├── AdminPanel.js       # Admin dashboard
│       │   └── Login.js
│       └── services/api.js
├── docker-compose.yml
└── .env.example
```

---

## ⚙️ Setup

### Option 1 — Docker (Recommended)
```bash
git clone https://github.com/Nehagoswami21/customer-support-chatbot-portal.git
cd customer-support-chatbot-portal
cp .env.example .env   # Add your OpenAI key
docker-compose up --build
```

### Option 2 — Manual

**Backend:**
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

**Frontend:**
```bash
cd frontend
npm install
npm start
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000 |
| Swagger Docs | http://localhost:8000/docs |

---

## 🔑 Environment Variables

```env
DATABASE_URL=postgresql://user:password@localhost/supportdb
JWT_SECRET=your_jwt_secret
OPENAI_API_KEY=your_openai_key
```

---

## 📡 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/login` | User login |
| POST | `/auth/register` | User registration |
| WS | `/chat/ws/{room_id}` | WebSocket chat |
| GET | `/tickets` | List tickets |
| POST | `/tickets` | Create ticket |
| PUT | `/tickets/{id}` | Update ticket status |

---

## 🔐 Default Admin

```
Email: admin@example.com
Password: admin123
```
> ⚠️ Change credentials before deploying to production.

---

## 📄 License

MIT
