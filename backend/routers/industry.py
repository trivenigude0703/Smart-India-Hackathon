from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from pydantic import BaseModel
from database import get_db
from models.models import IndustryProfile

router = APIRouter(prefix="/api/industry", tags=["Industry"])


class IndustryOut(BaseModel):
    id: int
    industry_id: str
    name: str
    domain: str
    technologies: str
    collaboration_types: str
    location: str

    class Config:
        from_attributes = True


@router.get("/", response_model=list[IndustryOut])
def list_industries(db: Session = Depends(get_db)):
    """List all industry profiles."""
    return db.query(IndustryProfile).all()


@router.get("/search", response_model=list[IndustryOut])
def search_industries(q: str = Query(..., min_length=1), db: Session = Depends(get_db)):
    """Search industries by domain or technology."""
    return (
        db.query(IndustryProfile)
        .filter(
            or_(
                IndustryProfile.name.ilike(f"%{q}%"),
                IndustryProfile.domain.ilike(f"%{q}%"),
                IndustryProfile.technologies.ilike(f"%{q}%"),
            )
        )
        .all()
    )


@router.get("/{industry_id}", response_model=IndustryOut)
def get_industry(industry_id: str, db: Session = Depends(get_db)):
    """Get a single industry profile."""
    industry = db.query(IndustryProfile).filter(IndustryProfile.industry_id == industry_id).first()
    if not industry:
        raise HTTPException(status_code=404, detail="Industry not found")
    return industry
