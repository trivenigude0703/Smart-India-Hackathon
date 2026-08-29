"""
Module 6 — Priority Calculation
Score each challenge 0–100 based on severity, urgency, and affected population.

Formula:
  severity_score  : High=40, Medium=20, Low=5
  urgency_score   : High=40, Medium=20, Low=5
  population_score: 0–20 based on affected_population
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models.models import Challenge

router = APIRouter(prefix="/api/priority", tags=["priority"])


SEVERITY_SCORES = {"High": 40, "Medium": 20, "Low": 5}
URGENCY_SCORES = {"High": 40, "Medium": 20, "Low": 5}
TIER_MAP = [
    (80, "Critical"),
    (55, "High"),
    (30, "Medium"),
    (0, "Low"),
]


def _population_score(pop: int) -> int:
    if pop >= 100_000:
        return 20
    if pop >= 50_000:
        return 16
    if pop >= 10_000:
        return 12
    if pop >= 5_000:
        return 8
    if pop >= 1_000:
        return 4
    return 1


def _compute(challenge: Challenge) -> dict:
    sev = SEVERITY_SCORES.get(challenge.severity, 20)
    urg = URGENCY_SCORES.get(challenge.urgency, 20)
    pop = _population_score(challenge.affected_population or 0)
    total = sev + urg + pop

    tier = "Low"
    for threshold, label in TIER_MAP:
        if total >= threshold:
            tier = label
            break

    return {
        "challenge_id": challenge.challenge_id,
        "priority_score": total,
        "tier": tier,
        "breakdown": {
            "severity_score": sev,
            "urgency_score": urg,
            "population_score": pop,
        },
    }


@router.get("/{challenge_id}")
def get_priority(challenge_id: str, db: Session = Depends(get_db)):
    """Return priority score and tier for a single challenge."""
    c = db.query(Challenge).filter(Challenge.challenge_id == challenge_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Challenge not found")
    return _compute(c)


@router.post("/bulk")
def bulk_priority(db: Session = Depends(get_db)):
    """Return priority scores for all challenges, sorted by score descending."""
    challenges = db.query(Challenge).all()
    results = [_compute(c) for c in challenges]
    results.sort(key=lambda r: r["priority_score"], reverse=True)
    return {"results": results, "total": len(results)}
