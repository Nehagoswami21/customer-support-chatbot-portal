# Customer Support Chatbot Portal

A full-stack customer support chatbot portal with real-time chat, AI-powered FAQ responses, and ticket management.

## Tech Stack

- **Backend**: FastAPI, SQLAlchemy, PostgreSQL
- **Frontend**: React, TailwindCSS
- **Authentication**: JWT
- **AI**: OpenAI API
- **Real-time**: WebSockets
- **Containerization**: Docker + Docker Compose

## Quick Start

1. Clone and setup:
```bash
cp .env.example .env
# Edit .env with your configuration
```

2. Run with Docker:
```bash
docker-compose up --build
```

3. Access:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

## Default Admin User
- Email: admin@example.com
- Password: admin123

## Environment Variables

See `.env.example` for required configuration.