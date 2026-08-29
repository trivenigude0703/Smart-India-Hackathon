"""
Module 7 — Duplicate / Similar Challenge Detection
Uses keyword Jaccard similarity + district/domain exact matching to detect
challenges similar to a new submission (no ML library required).
"""
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session
import re

from database import get_db
from models.models import Challenge

router = APIRouter(prefix="/api/duplicates", tags=["duplicates"])

STOPWORDS = {"the", "a", "an", "is", "in", "of", "to", "and", "for", "on", "at",
             "by", "with", "from", "this", "that", "are", "was", "be", "been",
             "have", "has", "had", "it", "its", "we", "they", "our", "but", "not",
             "as", "so", "or", "also", "due", "which", "their", "there"}


class DuplicateRequest(BaseModel):
    title: str
    description: str
    district: str = ""
    domain: str = ""


class SimilarChallenge(BaseModel):
    challenge_id: str
    title: str
    district: str
    domain: str
    similarity_score: float


class DuplicateResponse(BaseModel):
    is_duplicate: bool
    similarity_score: float
    similar_challenges: list[SimilarChallenge]
    message: str


def _tokenize(text: str) -> set[str]:
    words = re.findall(r"\b[a-z]+\b", text.lower())
    return {w for w in words if w not in STOPWORDS and len(w) > 3}


def _jaccard(a: set, b: set) -> float:
    if not a or not b:
        return 0.0
    inter = a & b
    union = a | b
    return round(len(inter) / len(union), 3)


@router.post("/check", response_model=DuplicateResponse)
def check_duplicates(req: DuplicateRequest, db: Session = Depends(get_db)):
    """
    Check if the submitted challenge is similar to any existing one.
    Returns similarity scores and a list of the most similar challenges.
    """
    new_tokens = _tokenize(f"{req.title} {req.description}")
    challenges = db.query(Challenge).all()

    similar: list[dict] = []

    for c in challenges:
        existing_tokens = _tokenize(f"{c.title} {c.description}")
        text_sim = _jaccard(new_tokens, existing_tokens)

        # Boost score when district and/or domain match
        boost = 0.0
        if req.district and req.district.lower() == c.district.lower():
            boost += 0.15
        if req.domain and req.domain.lower() == c.domain.lower():
            boost += 0.10

        final_score = min(text_sim + boost, 1.0)

        if final_score >= 0.25:
            similar.append({
                "challenge_id": c.challenge_id,
                "title": c.title,
                "district": c.district,
                "domain": c.domain,
                "similarity_score": final_score,
            })

    similar.sort(key=lambda x: x["similarity_score"], reverse=True)
    top = similar[:5]

    is_dup = bool(top) and top[0]["similarity_score"] >= 0.55
    top_score = top[0]["similarity_score"] if top else 0.0

    if is_dup:
        msg = f"A very similar challenge already exists (similarity: {top_score:.0%}). Consider reviewing it before submitting."
    elif top:
        msg = f"Found {len(top)} related challenge(s). You may still submit if your issue is distinct."
    else:
        msg = "No similar challenges found. This appears to be a unique issue."

    return DuplicateResponse(
        is_duplicate=is_dup,
        similarity_score=top_score,
        similar_challenges=[SimilarChallenge(**s) for s in top],
        message=msg,
    )
