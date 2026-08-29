from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from database import get_db
from models.models import Challenge, HEIProfile, FacultyExpertise, StudentSkill, IndustryProfile, Project

router = APIRouter(prefix="/api/stats", tags=["Statistics"])


@router.get("/overview")
def get_overview_stats(db: Session = Depends(get_db)):
    """Get platform overview statistics for the dashboard."""
    return {
        "total_challenges": db.query(func.count(Challenge.id)).scalar() or 0,
        "total_heis": db.query(func.count(HEIProfile.id)).scalar() or 0,
        "total_faculty": db.query(func.count(FacultyExpertise.id)).scalar() or 0,
        "total_students": db.query(func.count(StudentSkill.id)).scalar() or 0,
        "total_industries": db.query(func.count(IndustryProfile.id)).scalar() or 0,
        "total_projects": db.query(func.count(Project.id)).scalar() or 0,
        "districts": db.query(func.count(func.distinct(Challenge.district))).scalar() or 0,
        "domains": db.query(func.count(func.distinct(Challenge.domain))).scalar() or 0,
    }


@router.get("/by-domain")
def get_stats_by_domain(db: Session = Depends(get_db)):
    """Get challenge count grouped by domain."""
    rows = (
        db.query(Challenge.domain, func.count(Challenge.id).label("count"))
        .group_by(Challenge.domain)
        .order_by(func.count(Challenge.id).desc())
        .all()
    )
    return [{"domain": r.domain, "count": r.count} for r in rows]


@router.get("/by-district")
def get_stats_by_district(db: Session = Depends(get_db)):
    """Get challenge count grouped by district (top 15)."""
    rows = (
        db.query(Challenge.district, func.count(Challenge.id).label("count"))
        .group_by(Challenge.district)
        .order_by(func.count(Challenge.id).desc())
        .limit(15)
        .all()
    )
    return [{"district": r.district, "count": r.count} for r in rows]


@router.get("/by-status")
def get_stats_by_status(db: Session = Depends(get_db)):
    """Get challenge count grouped by status."""
    rows = (
        db.query(Challenge.status, func.count(Challenge.id).label("count"))
        .group_by(Challenge.status)
        .order_by(func.count(Challenge.id).desc())
        .all()
    )
    return [{"status": r.status, "count": r.count} for r in rows]


@router.get("/by-severity")
def get_stats_by_severity(db: Session = Depends(get_db)):
    """Get challenge count grouped by severity."""
    rows = (
        db.query(Challenge.severity, func.count(Challenge.id).label("count"))
        .group_by(Challenge.severity)
        .all()
    )
    return [{"severity": r.severity, "count": r.count} for r in rows]
