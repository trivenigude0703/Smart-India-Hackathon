"""
Module 15 — Impact Measurement
Record and score the real-world impact of completed projects.
"""
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import Optional
from database import get_db
from models.models import ImpactReport, Project

router = APIRouter(prefix="/api/impact", tags=["Impact"])


class ImpactCreate(BaseModel):
    project_id: str
    beneficiaries: int = 0
    cost_reduction_pct: float = 0.0
    time_saved_hours: int = 0
    adoption_rate_pct: float = 0.0
    is_scalable: bool = False
    is_sustainable: bool = False
    notes: Optional[str] = None


def _compute_impact_score(report: ImpactCreate) -> float:
    """
    Weighted score 0-100:
      Beneficiaries   → 0-25 pts
      Cost Reduction  → 0-20 pts
      Adoption Rate   → 0-25 pts
      Sustainability  → 15 pts
      Scalability     → 15 pts
    """
    # Beneficiaries score (log scale)
    b = report.beneficiaries
    if b >= 100000:
        b_score = 25
    elif b >= 50000:
        b_score = 20
    elif b >= 10000:
        b_score = 15
    elif b >= 1000:
        b_score = 10
    elif b >= 100:
        b_score = 5
    else:
        b_score = 1

    cost_score = min(report.cost_reduction_pct / 5, 20.0)  # 100% → 20 pts
    adoption_score = min(report.adoption_rate_pct / 4, 25.0)  # 100% → 25 pts
    sustain_score = 15.0 if report.is_sustainable else 0.0
    scale_score = 15.0 if report.is_scalable else 0.0

    total = b_score + cost_score + adoption_score + sustain_score + scale_score
    return round(min(total, 100.0), 1)


def _serialize(r: ImpactReport) -> dict:
    return {
        "id": r.id,
        "project_id": r.project_id,
        "beneficiaries": r.beneficiaries,
        "cost_reduction_pct": r.cost_reduction_pct,
        "time_saved_hours": r.time_saved_hours,
        "adoption_rate_pct": r.adoption_rate_pct,
        "is_scalable": r.is_scalable,
        "is_sustainable": r.is_sustainable,
        "notes": r.notes,
        "impact_score": r.impact_score,
        "grade": _score_grade(r.impact_score),
        "created_at": str(r.created_at),
    }


def _score_grade(score: float) -> str:
    if score >= 80:
        return "Excellent"
    if score >= 60:
        return "High Impact"
    if score >= 40:
        return "Moderate"
    if score >= 20:
        return "Limited"
    return "Minimal"


@router.post("/")
def create_impact_report(body: ImpactCreate, db: Session = Depends(get_db)):
    """Record impact for a project."""
    project = db.query(Project).filter(Project.project_id == body.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    # Remove existing report if any
    existing = db.query(ImpactReport).filter(ImpactReport.project_id == body.project_id).first()
    if existing:
        db.delete(existing)
        db.commit()

    score = _compute_impact_score(body)
    report = ImpactReport(
        project_id=body.project_id,
        beneficiaries=body.beneficiaries,
        cost_reduction_pct=body.cost_reduction_pct,
        time_saved_hours=body.time_saved_hours,
        adoption_rate_pct=body.adoption_rate_pct,
        is_scalable=body.is_scalable,
        is_sustainable=body.is_sustainable,
        notes=body.notes,
        impact_score=score,
    )
    db.add(report)

    # Update project stage to "Impact Evaluation" if not already there
    if project.stage != "Impact Evaluation":
        project.stage = "Impact Evaluation"

    db.commit()
    db.refresh(report)
    return {"success": True, "impact": _serialize(report)}


@router.get("/{project_id}")
def get_impact_report(project_id: str, db: Session = Depends(get_db)):
    report = db.query(ImpactReport).filter(ImpactReport.project_id == project_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Impact report not found")
    return _serialize(report)


@router.get("/")
def list_impact_reports(db: Session = Depends(get_db)):
    reports = db.query(ImpactReport).order_by(ImpactReport.impact_score.desc()).all()
    return {"reports": [_serialize(r) for r in reports], "total": len(reports)}


@router.get("/summary/overview")
def impact_summary(db: Session = Depends(get_db)):
    """Aggregate impact stats across all reported projects."""
    reports = db.query(ImpactReport).all()
    if not reports:
        return {"total_projects": 0, "total_beneficiaries": 0, "avg_impact_score": 0, "high_impact_count": 0}

    total_beneficiaries = sum(r.beneficiaries for r in reports)
    avg_score = sum(r.impact_score for r in reports) / len(reports)
    high_count = sum(1 for r in reports if r.impact_score >= 60)

    return {
        "total_projects": len(reports),
        "total_beneficiaries": total_beneficiaries,
        "avg_impact_score": round(avg_score, 1),
        "high_impact_count": high_count,
        "scalable_count": sum(1 for r in reports if r.is_scalable),
        "sustainable_count": sum(1 for r in reports if r.is_sustainable),
    }
