"""
AI Matching Engine — Modules 9, 10, 11
Keyword-overlap scoring: matches a challenge to the best HEIs, Faculty, and Industry partners.
No external API required; runs fully in-process.
"""

import re
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
from models.models import Challenge, HEIProfile, FacultyExpertise, StudentSkill, IndustryProfile

router = APIRouter(prefix="/api/matching", tags=["Matching"])

# ─── Stop words to exclude from keyword extraction ─────────────────────────────
STOP_WORDS = {
    "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for",
    "of", "with", "by", "from", "is", "are", "was", "were", "be", "been",
    "have", "has", "had", "do", "does", "did", "will", "would", "could",
    "should", "may", "might", "this", "that", "these", "those", "it", "its",
    "as", "not", "no", "more", "many", "such", "into", "than", "about",
    "need", "needs", "lack", "poor", "due", "also", "can", "cannot",
}


def tokenize(text: str) -> set[str]:
    """Extract meaningful lowercase word tokens from a string."""
    if not text:
        return set()
    words = re.findall(r"[a-zA-Z]+", text.lower())
    return {w for w in words if len(w) > 3 and w not in STOP_WORDS}


def split_semicolon(text: str) -> list[str]:
    """Split a semicolon-separated field into a list."""
    if not text:
        return []
    return [s.strip() for s in text.split(";") if s.strip()]


def score_text(candidate_text: str, keywords: set[str]) -> tuple[int, list[str]]:
    """
    Score a candidate text against a keyword set.
    Returns (score, matched_keywords_list).
    """
    candidate_tokens = tokenize(candidate_text)
    matched = keywords & candidate_tokens
    # Also do substring matching for multi-word domain phrases
    matched_phrases = []
    for kw in keywords:
        if len(kw) > 4 and kw in candidate_text.lower():
            matched_phrases.append(kw)
    all_matched = matched | set(matched_phrases)
    return len(all_matched), sorted(all_matched)


def build_challenge_keywords(challenge: Challenge) -> set[str]:
    """Build a rich keyword set from a challenge."""
    keywords = set()
    # Domain gets highest weight — add its words and the domain itself
    if challenge.domain:
        keywords.add(challenge.domain.lower().strip())
        keywords |= tokenize(challenge.domain)
    # Title words
    keywords |= tokenize(challenge.title)
    # First 200 chars of description
    keywords |= tokenize((challenge.description or "")[:300])
    return keywords


# ─── Main endpoint ──────────────────────────────────────────────────────────────

@router.get("/challenge/{challenge_id}")
def match_challenge(
    challenge_id: str,
    top_n: int = 5,
    db: Session = Depends(get_db),
):
    """
    Match a challenge to the best HEIs, faculty, and industry partners.
    Returns top_n of each, ranked by keyword overlap score.
    """
    challenge = db.query(Challenge).filter(Challenge.challenge_id == challenge_id).first()
    if not challenge:
        raise HTTPException(status_code=404, detail="Challenge not found")

    keywords = build_challenge_keywords(challenge)

    # ── Match HEIs ────────────────────────────────────────────────────────────
    hei_results = []
    for hei in db.query(HEIProfile).all():
        candidate_text = f"{hei.research_domains} {hei.technologies} {hei.departments}"
        score, matched_kw = score_text(candidate_text, keywords)
        if score > 0:
            hei_results.append({
                "hei_id": hei.hei_id,
                "name": hei.name,
                "district": hei.district,
                "research_domains": split_semicolon(hei.research_domains),
                "technologies": split_semicolon(hei.technologies),
                "departments": split_semicolon(hei.departments),
                "match_score": score,
                "matched_keywords": matched_kw,
            })
    hei_results.sort(key=lambda x: x["match_score"], reverse=True)
    hei_results = hei_results[:top_n]

    # ── Match Faculty ─────────────────────────────────────────────────────────
    faculty_results = []
    # Build a quick HEI name map
    hei_name_map = {h.hei_id: h.name for h in db.query(HEIProfile).all()}
    for faculty in db.query(FacultyExpertise).all():
        candidate_text = f"{faculty.expertise} {faculty.technologies} {faculty.department}"
        score, matched_kw = score_text(candidate_text, keywords)
        if score > 0:
            faculty_results.append({
                "faculty_id": faculty.faculty_id,
                "name": faculty.name,
                "hei_id": faculty.hei_id,
                "hei_name": hei_name_map.get(faculty.hei_id, "Unknown HEI"),
                "department": faculty.department,
                "expertise": split_semicolon(faculty.expertise),
                "technologies": split_semicolon(faculty.technologies),
                "match_score": score,
                "matched_keywords": matched_kw,
            })
    faculty_results.sort(key=lambda x: x["match_score"], reverse=True)
    faculty_results = faculty_results[:top_n]

    # ── Match Industry ────────────────────────────────────────────────────────
    industry_results = []
    for industry in db.query(IndustryProfile).all():
        candidate_text = f"{industry.domain} {industry.technologies} {industry.collaboration_types}"
        score, matched_kw = score_text(candidate_text, keywords)
        if score > 0:
            industry_results.append({
                "industry_id": industry.industry_id,
                "name": industry.name,
                "domain": industry.domain,
                "location": industry.location,
                "technologies": split_semicolon(industry.technologies),
                "collaboration_types": split_semicolon(industry.collaboration_types),
                "match_score": score,
                "matched_keywords": matched_kw,
            })
    industry_results.sort(key=lambda x: x["match_score"], reverse=True)
    industry_results = industry_results[:top_n]

    return {
        "challenge": {
            "challenge_id": challenge.challenge_id,
            "title": challenge.title,
            "domain": challenge.domain,
            "district": challenge.district,
            "severity": challenge.severity,
            "urgency": challenge.urgency,
            "affected_population": challenge.affected_population,
            "status": challenge.status,
            "keywords_used": sorted(keywords),
        },
        "matched_heis": hei_results,
        "matched_faculty": faculty_results,
        "matched_industry": industry_results,
        "summary": {
            "heis_matched": len(hei_results),
            "faculty_matched": len(faculty_results),
            "industry_matched": len(industry_results),
        },
    }
