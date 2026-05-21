# Customer Support Chatbot Portal - Project Structure

## 📁 Project Overview

```
Customer Support Chatbot Portal/
├── 🐳 docker-compose.yml          # Multi-service orchestration
├── 📄 .env.example                # Environment variables template
├── 🚀 start-dev.bat              # Development startup script
├── 📖 README.md                   # Project documentation
├── 📋 PROJECT_STRUCTURE.md        # This file
│
├── 🔧 backend/                    # FastAPI Backend
│   ├── 🐳 Dockerfile
│   ├── 📦 requirements.txt
│   ├── 🚀 main.py                # FastAPI app entry point
│   ├── 🗄️ init_db.py             # Database initialization
│   │
│   └── 📁 app/
│       ├── 🔐 core/
│       │   ├── database.py        # Database configuration
│       │   └── security.py        # JWT & password handling
│       │
│       ├── 📊 models/
│       │   └── models.py          # SQLAlchemy models
│       │
│       ├── 🛣️ routers/
│       │   ├── auth.py            # Authentication endpoints
│       │   ├── tickets.py         # Ticket management
│       │   └── chat.py            # Chat & bot integration
│       │
│       └── 🔧 services/
│           ├── chatbot_service.py # OpenAI integration
│           └── websocket_manager.py # Real-time chat
│
└── 🎨 frontend/                   # React Frontend
    ├── 🐳 Dockerfile
    ├── 📦 package.json
    ├── ⚙️ tailwind.config.js
    ├── ⚙️ postcss.config.js
    │
    ├── 📁 public/
    │   └── index.html
    │
    └── 📁 src/
        ├── 🚀 index.js            # React entry point
        ├── 📱 App.js              # Main app component
        ├── 🎨 index.css           # TailwindCSS imports
        │
        ├── 🎣 hooks/
        │   └── useAuth.js         # Authentication context
        │
        ├── 🔧 services/
        │   └── api.js             # API client configuration
        │
        ├── 🧩 components/
        │   └── Navbar.js          # Navigation component
        │
        └── 📄 pages/
            ├── Login.js           # Login page
            ├── Register.js        # Registration page
            ├── Chat.js            # Chat interface
            ├── Tickets.js         # Ticket management
            └── AdminPanel.js      # Admin dashboard
```

## 🚀 Key Features Implemented

### 🔐 Authentication & Authorization
- JWT-based authentication
- Role-based access control (User/Admin)
- Protected routes and API endpoints

### 💬 Chat System
- Real-time chat interface
- OpenAI GPT integration for FAQ responses
- Automatic ticket creation when bot cannot answer
- Chat history persistence

### 🎫 Ticket Management
- Create, view, and manage support tickets
- Ticket messaging system
- Status tracking (Open, In Progress, Resolved, Closed)
- Background task notifications

### 👨‍💼 Admin Panel
- Comprehensive ticket overview
- Ticket statistics dashboard
- Admin response system
- Ticket filtering and management

### 🔌 Real-time Features
- WebSocket integration for live chat
- Real-time message updates
- Admin-user communication

### 🗄️ Database Schema
- **Users**: Authentication and profile data
- **Tickets**: Support ticket information
- **TicketMessages**: Ticket conversation history
- **ChatMessages**: Bot chat history

## 🛠️ Technology Stack

| Component | Technology | Purpose |
|-----------|------------|---------|
| **Backend** | FastAPI | REST API & WebSocket server |
| **Frontend** | React 18 | User interface |
| **Styling** | TailwindCSS | Responsive design |
| **Database** | PostgreSQL | Data persistence |
| **ORM** | SQLAlchemy | Database operations |
| **Auth** | JWT | Secure authentication |
| **AI** | OpenAI API | Chatbot responses |
| **Real-time** | WebSockets | Live chat |
| **Container** | Docker | Application deployment |

## 🔧 Configuration

### Environment Variables
- `DATABASE_URL`: PostgreSQL connection string
- `JWT_SECRET_KEY`: JWT signing key
- `OPENAI_API_KEY`: OpenAI API key for chatbot
- `ACCESS_TOKEN_EXPIRE_MINUTES`: Token expiration time

### Default Admin Account
- **Email**: admin@example.com
- **Password**: admin123

## 📈 Production Considerations

### Security
- Change default JWT secret key
- Use strong admin password
- Enable HTTPS in production
- Implement rate limiting
- Add input validation and sanitization

### Scalability
- Add Redis for session management
- Implement database connection pooling
- Add caching layer
- Use load balancer for multiple instances

### Monitoring
- Add logging and monitoring
- Implement health checks
- Add error tracking
- Monitor API performance

### Features to Add
- Email notifications
- File upload support
- Advanced ticket filtering
- User profile management
- Ticket assignment system
- Knowledge base integration