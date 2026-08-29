"""
Modules 13 & 14 — Project Creation & Management
Convert validated challenges into tracked projects with milestones and tasks.
"""
import random
import string
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import Optional, List
from database import get_db
from models.models import Project, Milestone, ProjectTask, TeamMember, Challenge, CollaborationRequest

router = APIRouter(prefix="/api/projects", tags=["Projects"])

PROJECT_STAGES = [
    "Challenge Submitted", "Validated", "AI Matching", "HEI Assigned",
    "Team Formed", "Industry Collaboration", "In Progress",
    "Community Feedback", "Impact Evaluation"
]


def _gen_project_id() -> str:
    return "PRJ-" + "".join(random.choices(string.digits, k=5))


def _serialize_project(p: Project, include_milestones: bool = False) -> dict:
    data = {
        "id": p.id,
        "project_id": p.project_id,
        "challenge_id": p.challenge_id,
        "title": p.title,
        "description": p.description,
        "stage": p.stage,
        "assigned_hei_id": p.assigned_hei_id,
        "lead_faculty_id": p.lead_faculty_id,
        "industry_partner_id": p.industry_partner_id,
        "created_at": str(p.created_at),
        "updated_at": str(p.updated_at),
        "team_members": [
            {"id": m.id, "name": m.name, "role": m.role, "entity_type": m.entity_type}
            for m in p.team_members
        ],
    }
    if include_milestones:
        data["milestones"] = [
            {
                "id": ms.id,
                "title": ms.title,
                "description": ms.description,
                "due_date": ms.due_date,
                "status": ms.status,
                "deliverable": ms.deliverable,
                "tasks": [
                    {"id": t.id, "title": t.title, "assigned_to": t.assigned_to,
                     "status": t.status, "due_date": t.due_date}
                    for t in ms.tasks
                ],
            }
            for ms in p.milestones
        ]
    return data


# ── Pydantic schemas ─────────────────────────────────────────────────────────

class ProjectCreate(BaseModel):
    challenge_id: str
    title: str
    description: Optional[str] = None
    assigned_hei_id: Optional[str] = None
    lead_faculty_id: Optional[str] = None
    industry_partner_id: Optional[str] = None


class StageUpdate(BaseModel):
    stage: str


class ResourceUpdate(BaseModel):
    assigned_hei_id: Optional[str] = None
    lead_faculty_id: Optional[str] = None
    industry_partner_id: Optional[str] = None


class MilestoneCreate(BaseModel):
    title: str
    description: Optional[str] = None
    due_date: Optional[str] = None
    deliverable: Optional[str] = None


class TaskCreate(BaseModel):
    title: str
    assigned_to: Optional[str] = None
    due_date: Optional[str] = None


class TaskStatusUpdate(BaseModel):
    status: str


class TeamMemberAdd(BaseModel):
    name: str
    role: str
    entity_id: Optional[str] = None
    entity_type: Optional[str] = None  # "faculty" | "student"


class CollaborationRequestCreate(BaseModel):
    hei_id: str
    industry_id: str
    message: Optional[str] = None


class CollaborationRequestStatusUpdate(BaseModel):
    status: str


# ── Project CRUD ─────────────────────────────────────────────────────────────

@router.get("/")
def list_projects(db: Session = Depends(get_db)):
    """List all projects."""
    projects = db.query(Project).order_by(Project.created_at.desc()).all()
    return {"projects": [_serialize_project(p) for p in projects], "total": len(projects)}


@router.post("/")
def create_project(body: ProjectCreate, db: Session = Depends(get_db)):
    """Create a project from a validated challenge."""
    challenge = db.query(Challenge).filter(Challenge.challenge_id == body.challenge_id).first()
    if not challenge:
        raise HTTPException(status_code=404, detail="Challenge not found")

    # Generate unique project_id
    pid = _gen_project_id()
    while db.query(Project).filter(Project.project_id == pid).first():
        pid = _gen_project_id()

    project = Project(
        project_id=pid,
        challenge_id=body.challenge_id,
        title=body.title or challenge.title,
        description=body.description,
        stage="Challenge Submitted",
        assigned_hei_id=body.assigned_hei_id,
        lead_faculty_id=body.lead_faculty_id,
        industry_partner_id=body.industry_partner_id,
    )
    db.add(project)

    # Auto-generate default milestones
    default_milestones = [
        ("Needs Assessment & Research", "Conduct baseline survey and stakeholder mapping", "Week 4"),
        ("Solution Design", "Finalize solution architecture and tech stack", "Week 8"),
        ("MVP Development", "Build and internally test minimum viable product", "Week 16"),
        ("Pilot Deployment", "Deploy to pilot area and gather user feedback", "Week 24"),
        ("Impact Evaluation", "Measure outcomes against success metrics", "Week 28"),
    ]
    db.commit()
    db.refresh(project)

    for title, desc, due in default_milestones:
        ms = Milestone(project_id=pid, title=title, description=desc, due_date=due, status="Pending")
        db.add(ms)
    db.commit()
    db.refresh(project)

    return {"success": True, "project": _serialize_project(project, include_milestones=True)}


# ── Collaboration Requests Endpoints ─────────────────────────────────────────

@router.get("/collaboration-requests")
def list_industry_requests(industry_id: str = "", db: Session = Depends(get_db)):
    from models.models import HEIProfile, IndustryProfile
    query = db.query(CollaborationRequest)
    if industry_id:
        query = query.filter(CollaborationRequest.industry_id == industry_id)
    reqs = query.order_by(CollaborationRequest.created_at.desc()).all()

    out = []
    for r in reqs:
        p = db.query(Project).filter(Project.project_id == r.project_id).first()
        hei = db.query(HEIProfile).filter(HEIProfile.hei_id == r.hei_id).first()
        ind = db.query(IndustryProfile).filter(IndustryProfile.industry_id == r.industry_id).first()

        hei_name = hei.name if hei else r.hei_id
        if p:
            if hei_name == r.hei_id and p.assigned_hei_id:
                p_hei = db.query(HEIProfile).filter(HEIProfile.hei_id == p.assigned_hei_id).first()
                if p_hei:
                    hei_name = p_hei.name
            if hei_name == r.hei_id and p.challenge_id:
                c = db.query(Challenge).filter(Challenge.challenge_id == p.challenge_id).first()
                if c and c.status and "Assigned to " in c.status:
                    hei_name = c.status.replace("Assigned to ", "").split(" (")[0].strip()

        out.append({
            "id": r.id,
            "project_id": r.project_id,
            "project_title": p.title if p else r.project_id,
            "hei_id": r.hei_id,
            "hei_name": hei_name or "Academic Institution",
            "industry_id": r.industry_id,
            "industry_name": ind.name if ind else r.industry_id,
            "message": r.message,
            "status": r.status,
            "created_at": str(r.created_at),
        })
    return {"requests": out}


@router.patch("/collaboration-requests/{request_id}/status")
def update_collaboration_request_status(request_id: int, body: CollaborationRequestStatusUpdate, db: Session = Depends(get_db)):
    if body.status not in {"Accepted", "Rejected"}:
        raise HTTPException(status_code=400, detail="Status must be Accepted or Rejected")

    req = db.query(CollaborationRequest).filter(CollaborationRequest.id == request_id).first()
    if not req:
        raise HTTPException(status_code=404, detail="Collaboration request not found")

    req.status = body.status
    db.commit()

    if body.status == "Accepted":
        project = db.query(Project).filter(Project.project_id == req.project_id).first()
        if project:
            project.industry_partner_id = req.industry_id
            if project.stage in ("Validated", "AI Matching", "HEI Assigned", "Team Formed"):
                project.stage = "Industry Collaboration"
            db.commit()

    return {"success": True, "request_id": request_id, "status": req.status}


@router.get("/{project_id}")
def get_project(project_id: str, db: Session = Depends(get_db)):
    p = db.query(Project).filter(Project.project_id == project_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    return _serialize_project(p, include_milestones=True)


@router.patch("/{project_id}/stage")
def update_stage(project_id: str, body: StageUpdate, db: Session = Depends(get_db)):
    """Advance or update the project lifecycle stage."""
    p = db.query(Project).filter(Project.project_id == project_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    if body.stage not in PROJECT_STAGES:
        raise HTTPException(status_code=400, detail=f"Invalid stage. Valid: {PROJECT_STAGES}")
    p.stage = body.stage
    db.commit()
    return {"success": True, "project_id": project_id, "new_stage": body.stage}


@router.patch("/{project_id}/resources")
def update_resources(project_id: str, body: ResourceUpdate, db: Session = Depends(get_db)):
    """Assign HEI, faculty, and industry partner to a project."""
    p = db.query(Project).filter(Project.project_id == project_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    if body.assigned_hei_id is not None:
        p.assigned_hei_id = body.assigned_hei_id or None
    if body.lead_faculty_id is not None:
        p.lead_faculty_id = body.lead_faculty_id or None
    if body.industry_partner_id is not None:
        p.industry_partner_id = body.industry_partner_id or None
    db.commit()
    # Auto-advance stage based on assigned resources
    if p.lead_faculty_id and p.stage in ("Validated", "AI Matching", "HEI Assigned", "Challenge Submitted"):
        p.stage = "Team Formed"
        db.commit()
    elif p.assigned_hei_id and p.stage in ("Validated", "AI Matching", "Challenge Submitted"):
        p.stage = "HEI Assigned"
        db.commit()
    db.refresh(p)
    return {"success": True, "project_id": project_id, "stage": p.stage,
            "assigned_hei_id": p.assigned_hei_id,
            "lead_faculty_id": p.lead_faculty_id,
            "industry_partner_id": p.industry_partner_id}


# ── Milestones ───────────────────────────────────────────────────────────────

@router.post("/{project_id}/milestones")
def add_milestone(project_id: str, body: MilestoneCreate, db: Session = Depends(get_db)):
    p = db.query(Project).filter(Project.project_id == project_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    ms = Milestone(
        project_id=project_id, title=body.title,
        description=body.description, due_date=body.due_date,
        deliverable=body.deliverable, status="Pending"
    )
    db.add(ms)
    db.commit()
    db.refresh(ms)
    return {"success": True, "milestone_id": ms.id, "title": ms.title}


@router.patch("/milestones/{milestone_id}/status")
def update_milestone_status(milestone_id: int, body: TaskStatusUpdate, db: Session = Depends(get_db)):
    ms = db.query(Milestone).filter(Milestone.id == milestone_id).first()
    if not ms:
        raise HTTPException(status_code=404, detail="Milestone not found")
    ms.status = body.status
    db.commit()
    return {"success": True, "milestone_id": milestone_id, "new_status": body.status}


@router.post("/milestones/{milestone_id}/tasks")
def add_task(milestone_id: int, body: TaskCreate, db: Session = Depends(get_db)):
    ms = db.query(Milestone).filter(Milestone.id == milestone_id).first()
    if not ms:
        raise HTTPException(status_code=404, detail="Milestone not found")
    task = ProjectTask(
        milestone_id=milestone_id, title=body.title,
        assigned_to=body.assigned_to, due_date=body.due_date, status="Pending"
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return {"success": True, "task_id": task.id}


@router.patch("/tasks/{task_id}/status")
def update_task_status(task_id: int, body: TaskStatusUpdate, db: Session = Depends(get_db)):
    task = db.query(ProjectTask).filter(ProjectTask.id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    task.status = body.status
    db.commit()
    return {"success": True, "task_id": task_id, "new_status": body.status}


# ── Team Members ─────────────────────────────────────────────────────────────

@router.post("/{project_id}/team")
def add_team_member(project_id: str, body: TeamMemberAdd, db: Session = Depends(get_db)):
    p = db.query(Project).filter(Project.project_id == project_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Project not found")
    member = TeamMember(
        project_id=project_id, name=body.name, role=body.role,
        entity_id=body.entity_id, entity_type=body.entity_type
    )
    db.add(member)
    db.commit()
    db.refresh(member)
    if p.stage in ("Validated", "AI Matching", "HEI Assigned"):
        p.stage = "Team Formed"
        db.commit()
    return {"success": True, "member_id": member.id}


@router.delete("/team/{member_id}")
def remove_team_member(member_id: int, db: Session = Depends(get_db)):
    m = db.query(TeamMember).filter(TeamMember.id == member_id).first()
    if not m:
        raise HTTPException(status_code=404, detail="Member not found")
    db.delete(m)
    db.commit()
    return {"success": True}


@router.post("/{project_id}/collaboration-request")
def create_collaboration_request(project_id: str, body: CollaborationRequestCreate, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.project_id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    if not body.hei_id:
        raise HTTPException(status_code=400, detail="HEI ID is required")
    if not body.industry_id:
        raise HTTPException(status_code=400, detail="Industry ID is required")

    req = CollaborationRequest(
        project_id=project_id,
        hei_id=body.hei_id,
        industry_id=body.industry_id,
        message=body.message or f"HEI {body.hei_id} requests collaboration for this project.",
        status="Pending",
    )
    db.add(req)
    # Auto-assign industry_partner_id and advance project stage
    project.industry_partner_id = body.industry_id
    if project.stage in ("Validated", "AI Matching", "HEI Assigned", "Team Formed"):
        project.stage = "Industry Collaboration"
    db.commit()
    db.refresh(req)
    return {"success": True, "request": {"id": req.id, "status": req.status, "industry_id": req.industry_id}, "project_stage": project.stage}


@router.get("/{project_id}/collaboration-requests")
def list_collaboration_requests(project_id: str, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.project_id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    reqs = db.query(CollaborationRequest).filter(CollaborationRequest.project_id == project_id).order_by(CollaborationRequest.created_at.desc()).all()
    return {"requests": [{
        "id": r.id,
        "project_id": r.project_id,
        "hei_id": r.hei_id,
        "industry_id": r.industry_id,
        "message": r.message,
        "status": r.status,
        "created_at": str(r.created_at),
    } for r in reqs]}



