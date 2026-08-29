"""
Module 17 — Notifications & Communication
Create, list, and mark-as-read notifications for platform events.
"""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import Optional
from database import get_db
from models.models import Notification

router = APIRouter(prefix="/api/notifications", tags=["Notifications"])


class NotificationCreate(BaseModel):
    user_id: Optional[int] = None  # None = broadcast to all
    title: str
    message: str
    type: str = "info"       # info | success | warning | alert
    related_id: Optional[str] = None


def _serialize(n: Notification) -> dict:
    return {
        "id": n.id,
        "user_id": n.user_id,
        "title": n.title,
        "message": n.message,
        "type": n.type,
        "is_read": n.is_read,
        "related_id": n.related_id,
        "created_at": str(n.created_at),
    }


@router.post("/")
def create_notification(body: NotificationCreate, db: Session = Depends(get_db)):
    n = Notification(
        user_id=body.user_id,
        title=body.title,
        message=body.message,
        type=body.type,
        related_id=body.related_id,
    )
    db.add(n)
    db.commit()
    db.refresh(n)
    return {"success": True, "notification": _serialize(n)}


@router.get("/")
def list_notifications(user_id: Optional[int] = None, db: Session = Depends(get_db)):
    """List notifications for a user (includes broadcasts with user_id=None)."""
    q = db.query(Notification).order_by(Notification.created_at.desc())
    if user_id is not None:
        q = q.filter((Notification.user_id == user_id) | (Notification.user_id == None))
    notifs = q.limit(50).all()
    unread = sum(1 for n in notifs if not n.is_read)
    return {"notifications": [_serialize(n) for n in notifs], "unread": unread, "total": len(notifs)}


@router.patch("/{notification_id}/read")
def mark_read(notification_id: int, db: Session = Depends(get_db)):
    n = db.query(Notification).filter(Notification.id == notification_id).first()
    if not n:
        raise HTTPException(status_code=404, detail="Notification not found")
    n.is_read = True
    db.commit()
    return {"success": True}


@router.patch("/mark-all-read")
def mark_all_read(user_id: Optional[int] = None, db: Session = Depends(get_db)):
    q = db.query(Notification).filter(Notification.is_read == False)
    if user_id is not None:
        q = q.filter((Notification.user_id == user_id) | (Notification.user_id == None))
    q.update({"is_read": True})
    db.commit()
    return {"success": True}


@router.delete("/{notification_id}")
def delete_notification(notification_id: int, db: Session = Depends(get_db)):
    n = db.query(Notification).filter(Notification.id == notification_id).first()
    if not n:
        raise HTTPException(status_code=404, detail="Notification not found")
    db.delete(n)
    db.commit()
    return {"success": True}
