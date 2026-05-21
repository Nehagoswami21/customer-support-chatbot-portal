from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List
from datetime import datetime
from app.core.database import get_db
from app.core.security import verify_token
from app.models.models import ChatMessage, User, Ticket
from app.services.chatbot_service import ChatbotService

router = APIRouter()

class ChatMessageCreate(BaseModel):
    message: str

class ChatMessageResponse(BaseModel):
    id: int
    message: str
    is_bot_response: bool
    user_name: str
    created_at: datetime

chatbot_service = ChatbotService()

async def create_ticket_from_chat(user_id: int, message: str, db: Session):
    """Background task to create ticket when bot cannot answer"""
    ticket = Ticket(
        title="Chatbot Escalation",
        description=f"User question: {message}\n\nThe chatbot was unable to provide a satisfactory answer.",
        user_id=user_id
    )
    db.add(ticket)
    db.commit()
    print(f"Created escalation ticket {ticket.id} for user {user_id}")

@router.post("/message", response_model=List[ChatMessageResponse])
async def send_message(
    message: ChatMessageCreate,
    background_tasks: BackgroundTasks,
    user_id: int = Depends(verify_token),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.id == user_id).first()
    
    # Save user message
    user_message = ChatMessage(
        user_id=user_id,
        message=message.message,
        is_bot_response=False
    )
    db.add(user_message)
    db.commit()
    db.refresh(user_message)
    
    # Get bot response
    bot_response_text, should_escalate = await chatbot_service.get_response(message.message)
    
    # Save bot response
    bot_message = ChatMessage(
        user_id=user_id,
        message=bot_response_text,
        is_bot_response=True
    )
    db.add(bot_message)
    db.commit()
    db.refresh(bot_message)
    
    # Create ticket if escalation needed
    if should_escalate:
        background_tasks.add_task(create_ticket_from_chat, user_id, message.message, db)
    
    return [
        ChatMessageResponse(
            id=user_message.id,
            message=user_message.message,
            is_bot_response=False,
            user_name=user.full_name,
            created_at=user_message.created_at
        ),
        ChatMessageResponse(
            id=bot_message.id,
            message=bot_message.message,
            is_bot_response=True,
            user_name="Support Bot",
            created_at=bot_message.created_at
        )
    ]

@router.get("/history", response_model=List[ChatMessageResponse])
async def get_chat_history(
    user_id: int = Depends(verify_token),
    db: Session = Depends(get_db)
):
    messages = db.query(ChatMessage).filter(
        ChatMessage.user_id == user_id
    ).order_by(ChatMessage.created_at).all()
    
    result = []
    for msg in messages:
        user = db.query(User).filter(User.id == msg.user_id).first()
        result.append(ChatMessageResponse(
            id=msg.id,
            message=msg.message,
            is_bot_response=msg.is_bot_response,
            user_name="Support Bot" if msg.is_bot_response else user.full_name,
            created_at=msg.created_at
        ))
    
    return result