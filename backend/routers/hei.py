from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from pydantic import BaseModel
from database import get_db
from models.models import HEIProfile

router = APIRouter(prefix="/api/heis", tags=["HEIs"])


class HEIOut(BaseModel):
    id: int
    hei_id: str
    name: str
    district: str
    research_domains: str
    departments: str
    technologies: str

    class Config:
        from_attributes = True


@router.get("/", response_model=list[HEIOut])
def list_heis(db: Session = Depends(get_db)):
    """List all HEI profiles."""
    return db.query(HEIProfile).all()


@router.get("/search", response_model=list[HEIOut])
def search_heis(q: str = Query(..., min_length=1), db: Session = Depends(get_db)):
    """Search HEIs by name, domain, or technology."""
    return (
        db.query(HEIProfile)
        .filter(
            or_(
                HEIProfile.name.ilike(f"%{q}%"),
                HEIProfile.research_domains.ilike(f"%{q}%"),
                HEIProfile.technologies.ilike(f"%{q}%"),
            )
        )
        .all()
    )


@router.get("/{hei_id}", response_model=HEIOut)
def get_hei(hei_id: str, db: Session = Depends(get_db)):
    """Get a single HEI profile."""
    hei = db.query(HEIProfile).filter(HEIProfile.hei_id == hei_id).first()
    if not hei:
        raise HTTPException(status_code=404, detail="HEI not found")
    return hei
