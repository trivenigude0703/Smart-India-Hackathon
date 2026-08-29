from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from pydantic import BaseModel
from typing import Optional
from database import get_db
from models.models import FacultyExpertise

router = APIRouter(prefix="/api/faculty", tags=["Faculty"])


class FacultyOut(BaseModel):
    id: int
    faculty_id: str
    hei_id: str
    name: str
    department: str
    expertise: str
    technologies: str

    class Config:
        from_attributes = True


@router.get("/", response_model=list[FacultyOut])
def list_faculty(hei_id: Optional[str] = None, db: Session = Depends(get_db)):
    """List all faculty, optionally filter by HEI."""
    query = db.query(FacultyExpertise)
    if hei_id:
        query = query.filter(FacultyExpertise.hei_id == hei_id)
    return query.all()


@router.get("/search", response_model=list[FacultyOut])
def search_faculty(q: str = Query(..., min_length=1), db: Session = Depends(get_db)):
    """Search faculty by expertise or technology."""
    return (
        db.query(FacultyExpertise)
        .filter(
            or_(
                FacultyExpertise.name.ilike(f"%{q}%"),
                FacultyExpertise.expertise.ilike(f"%{q}%"),
                FacultyExpertise.technologies.ilike(f"%{q}%"),
            )
        )
        .all()
    )
