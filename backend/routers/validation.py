"""
Module 8 — Challenge Validation
Admin/Government can approve, reject, or request more info for submitted challenges.

Endpoints:
  GET  /api/validation/pending                   → list Submitted challenges
  POST /api/validation/{id}/approve              → set status = Validated
  POST /api/validation/{id}/reject               → set status = Rejected
  POST /api/validation/{id}/request-info         → set status = More Info Needed
"""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import Optional

from database import get_db
from models.models import Challenge

router = APIRouter(prefix="/api/validation", tags=["validation"])


class RejectRequest(BaseModel):
    reason: Optional[str] = "Does not meet submission criteria"


class InfoRequest(BaseModel):
    note: Optional[str] = "Please provide additional details"


def _serialize(c: Challenge) -> dict:
    return {
        "id": c.id,
        "challenge_id": c.challenge_id,
        "title": c.title,
        "description": c.description,
        "district": c.district,
        "domain": c.domain,
        "severity": c.severity,
        "urgency": c.urgency,
        "affected_population": c.affected_population,
        "status": c.status,
        "created_at": str(c.created_at),
    }


@router.get("/pending")
def list_pending(db: Session = Depends(get_db)):
    """Return all challenges that are currently in 'Submitted' state."""
    pending = db.query(Challenge).filter(Challenge.status == "Submitted").all()
    return {"pending": [_serialize(c) for c in pending], "count": len(pending)}


@router.get("/all")
def list_all_for_validation(db: Session = Depends(get_db)):
    """Return all challenges for admin overview (any status)."""
    all_challenges = db.query(Challenge).order_by(Challenge.created_at.desc()).all()
    return {"challenges": [_serialize(c) for c in all_challenges], "count": len(all_challenges)}


@router.post("/{challenge_id}/approve")
def approve_challenge(challenge_id: str, db: Session = Depends(get_db)):
    """Approve a challenge — sets status to 'Validated'."""
    c = db.query(Challenge).filter(Challenge.challenge_id == challenge_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Challenge not found")
    c.status = "Validated"
    db.commit()
    db.refresh(c)
    return {"success": True, "challenge_id": challenge_id, "new_status": "Validated"}


@router.post("/{challenge_id}/reject")
def reject_challenge(challenge_id: str, body: RejectRequest, db: Session = Depends(get_db)):
    """Reject a challenge — sets status to 'Rejected'."""
    c = db.query(Challenge).filter(Challenge.challenge_id == challenge_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Challenge not found")
    c.status = "Rejected"
    db.commit()
    db.refresh(c)
    return {"success": True, "challenge_id": challenge_id, "new_status": "Rejected", "reason": body.reason}


@router.post("/{challenge_id}/request-info")
def request_info(challenge_id: str, body: InfoRequest, db: Session = Depends(get_db)):
    """Request more info — sets status to 'More Info Needed'."""
    c = db.query(Challenge).filter(Challenge.challenge_id == challenge_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Challenge not found")
    c.status = "More Info Needed"
    db.commit()
    db.refresh(c)
    return {"success": True, "challenge_id": challenge_id, "new_status": "More Info Needed", "note": body.note}
