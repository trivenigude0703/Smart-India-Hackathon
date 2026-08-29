import os
import uuid
import random
import string
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from sqlalchemy.orm import Session
from sqlalchemy import or_
from pydantic import BaseModel
from typing import Optional
from database import get_db
from models.models import Challenge, Project

UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "..", "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

router = APIRouter(prefix="/api/challenges", tags=["Challenges"])


class ChallengeCreate(BaseModel):
    title: str
    description: str
    district: str
    domain: str
    severity: str = "Medium"
    urgency: str = "Medium"
    affected_population: int = 0
    attachments: Optional[str] = None


class ChallengeOut(BaseModel):
    id: int
    challenge_id: str
    title: str
    description: str
    district: str
    domain: str
    severity: str
    urgency: str
    affected_population: int
    status: str
    assigned_hei_id: Optional[str] = None
    assigned_hei_name: Optional[str] = None
    lead_faculty_id: Optional[str] = None
    lead_faculty_name: Optional[str] = None

    class Config:
        from_attributes = True


def _enrich_challenge(c: Challenge, db: Session) -> dict:
    from models.models import HEIProfile, FacultyExpertise
    d = {
        "id": c.id,
        "challenge_id": c.challenge_id,
        "title": c.title,
        "description": c.description,
        "district": c.district,
        "domain": c.domain,
        "severity": c.severity,
        "urgency": c.urgency,
        "affected_population": c.affected_population,
        "status": c.status,
        "assigned_hei_id": None,
        "assigned_hei_name": None,
        "lead_faculty_id": None,
        "lead_faculty_name": None,
    }
    if c.status and "Assigned to " in c.status:
        if "(" in c.status and ")" in c.status:
            try:
                d["lead_faculty_name"] = c.status.split("(")[1].split(")")[0].strip()
            except Exception:
                pass
        d["assigned_hei_name"] = c.status.replace("Assigned to ", "").split(" (")[0].strip()

    proj = db.query(Project).filter(Project.challenge_id == c.challenge_id).first()
    if proj:
        if proj.assigned_hei_id:
            d["assigned_hei_id"] = proj.assigned_hei_id
            hei = db.query(HEIProfile).filter(HEIProfile.hei_id == proj.assigned_hei_id).first()
            if hei:
                d["assigned_hei_name"] = hei.name
        if proj.lead_faculty_id:
            d["lead_faculty_id"] = proj.lead_faculty_id
            fac = db.query(FacultyExpertise).filter(FacultyExpertise.faculty_id == proj.lead_faculty_id).first()
            if fac:
                d["lead_faculty_name"] = fac.name
    return d


@router.get("/", response_model=list[ChallengeOut])
def list_challenges(
    district: Optional[str] = None,
    domain: Optional[str] = None,
    severity: Optional[str] = None,
    status: Optional[str] = None,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    """List all challenges with optional filters."""
    query = db.query(Challenge)
    if district:
        query = query.filter(Challenge.district.ilike(f"%{district}%"))
    if domain:
        query = query.filter(Challenge.domain.ilike(f"%{domain}%"))
    if severity:
        query = query.filter(Challenge.severity == severity)
    if status:
        query = query.filter(Challenge.status == status)
    challenges = query.order_by(Challenge.id.desc()).offset(skip).limit(limit).all()
    return [_enrich_challenge(c, db) for c in challenges]


@router.get("/search", response_model=list[ChallengeOut])
def search_challenges(q: str = Query(..., min_length=1), db: Session = Depends(get_db)):
    """Search challenges by title or description."""
    results = (
        db.query(Challenge)
        .filter(
            or_(
                Challenge.title.ilike(f"%{q}%"),
                Challenge.description.ilike(f"%{q}%"),
            )
        )
        .order_by(Challenge.id.desc())
        .limit(50)
        .all()
    )
    return [_enrich_challenge(c, db) for c in results]


@router.get("/domains")
def get_domains(db: Session = Depends(get_db)):
    """Get all unique domains."""
    results = db.query(Challenge.domain).distinct().all()
    return [r[0] for r in results]


@router.get("/districts")
def get_districts(db: Session = Depends(get_db)):
    """Get all unique districts."""
    results = db.query(Challenge.district).distinct().all()
    return [r[0] for r in results]


@router.get("/{challenge_id}", response_model=ChallengeOut)
def get_challenge(challenge_id: str, db: Session = Depends(get_db)):
    """Get a single challenge by its challenge_id."""
    challenge = db.query(Challenge).filter(Challenge.challenge_id == challenge_id).first()
    if not challenge:
        raise HTTPException(status_code=404, detail="Challenge not found")
    return _enrich_challenge(challenge, db)


@router.post("/", response_model=ChallengeOut, status_code=201)
def create_challenge(data: ChallengeCreate, db: Session = Depends(get_db)):
    """Submit a new challenge."""
    # Generate next challenge_id
    last = db.query(Challenge).order_by(Challenge.id.desc()).first()
    next_num = 1 if not last else int(last.challenge_id[1:]) + 1
    new_id = f"C{next_num:03d}"

    challenge = Challenge(
        challenge_id=new_id,
        title=data.title,
        description=data.description,
        district=data.district,
        domain=data.domain,
        severity=data.severity,
        urgency=data.urgency,
        affected_population=data.affected_population,
        attachments=data.attachments,
        status="Submitted",
    )
    db.add(challenge)
    db.commit()
    db.refresh(challenge)
    return challenge


@router.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    """Upload a supporting document/image for a challenge."""
    ext = os.path.splitext(file.filename or "")[1].lower()
    allowed = {".jpg", ".jpeg", ".png", ".gif", ".pdf", ".doc", ".docx"}
    if ext not in allowed:
        raise HTTPException(status_code=400, detail="File type not allowed")
    unique_name = f"{uuid.uuid4().hex}{ext}"
    dest = os.path.join(UPLOAD_DIR, unique_name)
    with open(dest, "wb") as f:
        content = await file.read()
        f.write(content)
    return {"filename": unique_name, "url": f"/uploads/{unique_name}", "original": file.filename}


class ChallengeAssign(BaseModel):
    hei_id: str
    hei_name: Optional[str] = None
    faculty_id: Optional[str] = None
    faculty_name: Optional[str] = None
    notes: Optional[str] = None


@router.patch("/{challenge_id}/assign")
def assign_challenge_to_hei(challenge_id: str, data: ChallengeAssign, db: Session = Depends(get_db)):
    """Government official assigns a challenge to a suitable HEI and optional lead faculty."""
    challenge = db.query(Challenge).filter(Challenge.challenge_id == challenge_id).first()
    if not challenge:
        raise HTTPException(status_code=404, detail="Challenge not found")

    target_name = data.hei_name or data.hei_id
    if data.faculty_name:
        target_name += f" ({data.faculty_name})"
    challenge.status = f"Assigned to {target_name}"

    # Update or create project
    project = db.query(Project).filter(Project.challenge_id == challenge_id).first()
    target_stage = "Team Formed" if data.faculty_id else "HEI Assigned"
    if not project:
        pid = "PRJ-" + "".join(random.choices(string.digits, k=5))
        while db.query(Project).filter(Project.project_id == pid).first():
            pid = "PRJ-" + "".join(random.choices(string.digits, k=5))

        project = Project(
            project_id=pid,
            challenge_id=challenge_id,
            title=challenge.title,
            description=challenge.description,
            stage=target_stage,
            assigned_hei_id=data.hei_id,
            lead_faculty_id=data.faculty_id,
        )
        db.add(project)
    else:
        project.assigned_hei_id = data.hei_id
        if data.faculty_id:
            project.lead_faculty_id = data.faculty_id
        project.stage = target_stage

    db.commit()
    db.refresh(challenge)
    return {
        "success": True,
        "challenge_id": challenge_id,
        "assigned_hei_id": data.hei_id,
        "lead_faculty_id": data.faculty_id,
        "assigned_hei_name": target_name,
        "status": challenge.status,
        "project_stage": project.stage,
    }
