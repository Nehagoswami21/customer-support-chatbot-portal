from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
from app.core.database import get_db
from app.core.security import verify_token
from app.models.models import Ticket, TicketMessage, User, TicketStatus, UserRole
from app.services.chatbot_service import ChatbotService

router = APIRouter()

class TicketCreate(BaseModel):
    title: str
    description: str

class TicketMessageCreate(BaseModel):
    message: str


class TicketStatusUpdate(BaseModel):
    status: str

class TicketResponse(BaseModel):
    id: int
    title: str
    description: str
    status: str
    user_id: int
    user_name: str
    assigned_admin_id: Optional[int]
    created_at: datetime
    updated_at: Optional[datetime]

class TicketMessageResponse(BaseModel):
    id: int
    message: str
    is_admin_reply: bool
    user_name: str
    created_at: datetime

class TicketDetailResponse(BaseModel):
    ticket: TicketResponse
    messages: List[TicketMessageResponse]

async def send_ticket_notification(ticket_id: int, db: Session):
    """Background task to notify admins of new ticket"""
    # In production, this would send email/SMS notifications
    print(f"New ticket created: {ticket_id}")

@router.post("/", response_model=TicketResponse)
async def create_ticket(
    ticket: TicketCreate,
    background_tasks: BackgroundTasks,
    user_id: int = Depends(verify_token),
    db: Session = Depends(get_db)
):
    db_ticket = Ticket(
        title=ticket.title,
        description=ticket.description,
        user_id=user_id
    )
    db.add(db_ticket)
    db.commit()
    db.refresh(db_ticket)
    
    # Add background task for notification
    background_tasks.add_task(send_ticket_notification, db_ticket.id, db)
    
    user = db.query(User).filter(User.id == user_id).first()
    
    return TicketResponse(
        id=db_ticket.id,
        title=db_ticket.title,
        description=db_ticket.description,
        status=db_ticket.status.value,
        user_id=db_ticket.user_id,
        user_name=user.full_name,
        assigned_admin_id=db_ticket.assigned_admin_id,
        created_at=db_ticket.created_at,
        updated_at=db_ticket.updated_at
    )

@router.get("/", response_model=List[TicketResponse])
async def get_tickets(
    user_id: int = Depends(verify_token),
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.id == user_id).first()
    
    if user.role == UserRole.ADMIN:
        tickets = db.query(Ticket).all()
    else:
        tickets = db.query(Ticket).filter(Ticket.user_id == user_id).all()
    
    result = []
    for ticket in tickets:
        ticket_user = db.query(User).filter(User.id == ticket.user_id).first()
        result.append(TicketResponse(
            id=ticket.id,
            title=ticket.title,
            description=ticket.description,
            status=ticket.status.value,
            user_id=ticket.user_id,
            user_name=ticket_user.full_name,
            assigned_admin_id=ticket.assigned_admin_id,
            created_at=ticket.created_at,
            updated_at=ticket.updated_at
        ))
    
    return result

@router.get("/{ticket_id}", response_model=TicketDetailResponse)
async def get_ticket(
    ticket_id: int,
    user_id: int = Depends(verify_token),
    db: Session = Depends(get_db)
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    user = db.query(User).filter(User.id == user_id).first()
    if user.role != UserRole.ADMIN and ticket.user_id != user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    messages = db.query(TicketMessage).filter(TicketMessage.ticket_id == ticket_id).all()
    ticket_user = db.query(User).filter(User.id == ticket.user_id).first()
    
    message_responses = []
    for msg in messages:
        msg_user = db.query(User).filter(User.id == msg.user_id).first()
        message_responses.append(TicketMessageResponse(
            id=msg.id,
            message=msg.message,
            is_admin_reply=msg.is_admin_reply,
            user_name=msg_user.full_name,
            created_at=msg.created_at
        ))
    
    return TicketDetailResponse(
        ticket=TicketResponse(
            id=ticket.id,
            title=ticket.title,
            description=ticket.description,
            status=ticket.status.value,
            user_id=ticket.user_id,
            user_name=ticket_user.full_name,
            assigned_admin_id=ticket.assigned_admin_id,
            created_at=ticket.created_at,
            updated_at=ticket.updated_at
        ),
        messages=message_responses
    )

@router.post("/{ticket_id}/messages", response_model=TicketMessageResponse)
async def add_ticket_message(
    ticket_id: int,
    message: TicketMessageCreate,
    user_id: int = Depends(verify_token),
    db: Session = Depends(get_db)
):
    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    user = db.query(User).filter(User.id == user_id).first()
    if user.role != UserRole.ADMIN and ticket.user_id != user_id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    db_message = TicketMessage(
        ticket_id=ticket_id,
        user_id=user_id,
        message=message.message,
        is_admin_reply=(user.role == UserRole.ADMIN)
    )
    db.add(db_message)
    db.commit()
    db.refresh(db_message)
    
    return TicketMessageResponse(
        id=db_message.id,
        message=db_message.message,
        is_admin_reply=db_message.is_admin_reply,
        user_name=user.full_name,
        created_at=db_message.created_at
    )


@router.patch("/{ticket_id}/status", response_model=TicketResponse)
async def update_ticket_status(
    ticket_id: int,
    payload: TicketStatusUpdate,
    user_id: int = Depends(verify_token),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user or user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin access required")

    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    try:
        new_status = TicketStatus(payload.status)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid ticket status")

    ticket.status = new_status
    if not ticket.assigned_admin_id:
        ticket.assigned_admin_id = user.id
    db.commit()
    db.refresh(ticket)

    ticket_user = db.query(User).filter(User.id == ticket.user_id).first()
    return TicketResponse(
        id=ticket.id,
        title=ticket.title,
        description=ticket.description,
        status=ticket.status.value,
        user_id=ticket.user_id,
        user_name=ticket_user.full_name if ticket_user else "Unknown",
        assigned_admin_id=ticket.assigned_admin_id,
        created_at=ticket.created_at,
        updated_at=ticket.updated_at,
    )


@router.post("/{ticket_id}/suggest-reply")
async def suggest_ticket_reply(
    ticket_id: int,
    user_id: int = Depends(verify_token),
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user or user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin access required")

    ticket = db.query(Ticket).filter(Ticket.id == ticket_id).first()
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")

    bot = ChatbotService()
    reply, _ = await bot.get_response(f"{ticket.title}: {ticket.description}")
    return {"draft": reply}