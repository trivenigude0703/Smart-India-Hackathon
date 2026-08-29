from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from pydantic import BaseModel
from typing import Optional
from database import get_db
from models.models import StudentSkill

router = APIRouter(prefix="/api/students", tags=["Students"])


class StudentOut(BaseModel):
    id: int
    student_id: str
    hei_id: str
    name: str
    department: str
    skills: str
    interests: str

    class Config:
        from_attributes = True


@router.get("/", response_model=list[StudentOut])
def list_students(hei_id: Optional[str] = None, db: Session = Depends(get_db)):
    """List all students, optionally filter by HEI."""
    query = db.query(StudentSkill)
    if hei_id:
        query = query.filter(StudentSkill.hei_id == hei_id)
    return query.all()


@router.get("/search", response_model=list[StudentOut])
def search_students(q: str = Query(..., min_length=1), db: Session = Depends(get_db)):
    """Search students by skills or interests."""
    return (
        db.query(StudentSkill)
        .filter(
            or_(
                StudentSkill.name.ilike(f"%{q}%"),
                StudentSkill.skills.ilike(f"%{q}%"),
                StudentSkill.interests.ilike(f"%{q}%"),
            )
        )
        .all()
    )
