"""
Module 5 — AI Problem Analysis
Rule-based NLP to suggest domain, severity, urgency, keywords, and summary
from a challenge title + description. No external API required.
"""
from fastapi import APIRouter
from pydantic import BaseModel
import re
from collections import Counter

router = APIRouter(prefix="/api/analysis", tags=["analysis"])


# ── Domain keyword mapping ───────────────────────────────────────────────────

DOMAIN_KEYWORDS: dict[str, list[str]] = {
    "Agriculture": ["crop", "farmer", "agriculture", "harvest", "soil", "irrigation", "seeds", "fertilizer", "paddy", "wheat", "livestock", "cattle", "farm"],
    "Healthcare": ["health", "hospital", "disease", "doctor", "medicine", "patient", "clinic", "malaria", "tuberculosis", "nutrition", "maternal", "child", "medical"],
    "Education": ["school", "student", "teacher", "education", "literacy", "dropout", "college", "learning", "classroom", "training", "skill"],
    "Environment": ["pollution", "deforestation", "environment", "forest", "wildlife", "mining", "air quality", "carbon", "climate", "biodiversity", "ecology"],
    "Water Quality": ["water", "drinking water", "contamination", "borewell", "river", "pond", "sanitation", "sewage", "fluoride", "arsenic", "tds"],
    "Urban Infrastructure": ["road", "traffic", "city", "urban", "bridge", "building", "drainage", "construction", "municipality", "smart city"],
    "Rural Infrastructure": ["village", "rural", "panchayat", "road connectivity", "electrification", "remote area", "hinterland"],
    "Employment": ["unemployment", "jobs", "employment", "livelihood", "income", "work", "labour", "migrant", "skill development", "wages"],
    "Digital Infrastructure": ["internet", "connectivity", "broadband", "digital", "mobile network", "telecom", "network coverage", "cyber"],
    "Disaster Management": ["flood", "drought", "cyclone", "earthquake", "landslide", "disaster", "relief", "evacuation", "emergency response"],
    "Social Welfare": ["poverty", "tribal", "women", "child", "welfare", "social", "sc/st", "marginalized", "ration", "beneficiary"],
    "Energy": ["electricity", "power", "solar", "energy", "load shedding", "grid", "renewable", "fuel", "kerosene", "transformer"],
    "Sanitation": ["toilet", "open defecation", "ODF", "waste", "garbage", "cleanliness", "hygiene", "Swachh", "sewage"],
    "Wildlife": ["tiger", "elephant", "poaching", "wildlife", "reserve", "national park", "forest department", "man-animal conflict"],
    "Security": ["crime", "theft", "robbery", "police", "law enforcement", "naxal", "extremism", "security", "safety"],
    "Culture": ["culture", "heritage", "festival", "tribal art", "tradition", "language", "craft", "folk", "tourism"],
}

SEVERITY_HIGH = ["crisis", "emergency", "critical", "severe", "serious", "extreme", "dire", "deadly", "fatal", "catastrophic", "outbreak", "epidemic"]
SEVERITY_LOW = ["minor", "small", "slight", "minimal", "occasional", "rare", "infrequent"]

URGENCY_HIGH = ["immediate", "urgent", "now", "asap", "right away", "quickly", "fast", "no delay", "instant", "rapid", "acute"]
URGENCY_LOW = ["eventually", "long-term", "future", "planned", "gradual", "slow"]


class AnalyzeRequest(BaseModel):
    title: str
    description: str


class AnalyzeResponse(BaseModel):
    suggested_domain: str
    suggested_severity: str
    suggested_urgency: str
    keywords: list[str]
    summary: str
    domain_confidence: float


def _tokenize(text: str) -> list[str]:
    return re.findall(r"\b[a-z]+\b", text.lower())


def _suggest_domain(text: str) -> tuple[str, float]:
    words = _tokenize(text)
    text_lower = text.lower()
    scores: dict[str, int] = {}

    for domain, kws in DOMAIN_KEYWORDS.items():
        count = 0
        for kw in kws:
            if kw in text_lower:
                count += (2 if len(kw.split()) > 1 else 1)
        if count:
            scores[domain] = count

    if not scores:
        return "General", 0.0

    best = max(scores, key=lambda d: scores[d])
    total = sum(scores.values())
    confidence = round(scores[best] / max(total, 1), 2)
    return best, confidence


def _suggest_severity(text: str) -> str:
    tl = text.lower()
    if any(k in tl for k in SEVERITY_HIGH):
        return "High"
    if any(k in tl for k in SEVERITY_LOW):
        return "Low"
    return "Medium"


def _suggest_urgency(text: str) -> str:
    tl = text.lower()
    if any(k in tl for k in URGENCY_HIGH):
        return "High"
    if any(k in tl for k in URGENCY_LOW):
        return "Low"
    return "Medium"


STOPWORDS = {"the", "a", "an", "is", "in", "of", "to", "and", "for", "on", "at",
             "by", "with", "from", "this", "that", "are", "was", "be", "been",
             "have", "has", "had", "it", "its", "we", "they", "our", "but", "not",
             "as", "so", "or", "also", "due", "which", "their", "there", "than",
             "more", "very", "can", "will", "do", "no", "into", "over", "about"}


def _extract_keywords(text: str, top_n: int = 8) -> list[str]:
    words = _tokenize(text)
    meaningful = [w for w in words if w not in STOPWORDS and len(w) > 3]
    freq = Counter(meaningful)
    return [w for w, _ in freq.most_common(top_n)]


def _generate_summary(title: str, domain: str, severity: str, urgency: str) -> str:
    return (
        f"A {severity.lower()}-severity {domain} challenge titled '{title}' "
        f"requires {urgency.lower()}-urgency attention from relevant stakeholders in Jharkhand."
    )


@router.post("/analyze", response_model=AnalyzeResponse)
def analyze_challenge(req: AnalyzeRequest):
    """
    Analyze a challenge title and description to suggest domain, severity,
    urgency, keywords, and a brief summary using rule-based NLP.
    """
    combined = f"{req.title}. {req.description}"
    domain, confidence = _suggest_domain(combined)
    severity = _suggest_severity(combined)
    urgency = _suggest_urgency(combined)
    keywords = _extract_keywords(combined)
    summary = _generate_summary(req.title, domain, severity, urgency)

    return AnalyzeResponse(
        suggested_domain=domain,
        suggested_severity=severity,
        suggested_urgency=urgency,
        keywords=keywords,
        summary=summary,
        domain_confidence=confidence,
    )
