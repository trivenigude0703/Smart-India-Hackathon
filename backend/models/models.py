from sqlalchemy import Column, Integer, String, Text, ForeignKey, DateTime, func, Boolean, Float
from sqlalchemy.orm import relationship
from database import Base


# ─── User / Auth ────────────────────────────────────────────────────────────

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(200), unique=True, index=True, nullable=False)
    full_name = Column(String(200), nullable=False)
    hashed_password = Column(String(256), nullable=False)
    role = Column(String(50), nullable=False, default="Citizen")
    # Roles: Citizen | HEI | Faculty | Student | Industry | Government | Admin
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, server_default=func.now())

    def __repr__(self):
        return f"<User {self.email} [{self.role}]>"


# ─── Challenge ───────────────────────────────────────────────────────────────

class Challenge(Base):
    __tablename__ = "challenges"

    id = Column(Integer, primary_key=True, index=True)
    challenge_id = Column(String(10), unique=True, index=True, nullable=False)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=False)
    district = Column(String(100), nullable=False)
    domain = Column(String(100), nullable=False)
    severity = Column(String(20), nullable=False)
    urgency = Column(String(20), nullable=False)
    affected_population = Column(Integer, default=0)
    status = Column(String(50), default="Submitted")
    attachments = Column(Text, nullable=True)   # comma-separated file URLs
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())


    def __repr__(self):
        return f"<Challenge {self.challenge_id}: {self.title}>"


class HEIProfile(Base):
    __tablename__ = "hei_profiles"

    id = Column(Integer, primary_key=True, index=True)
    hei_id = Column(String(10), unique=True, index=True, nullable=False)
    name = Column(String(200), nullable=False)
    district = Column(String(100), nullable=False)
    research_domains = Column(Text, nullable=False)  # semicolon-separated
    departments = Column(Text, nullable=False)  # semicolon-separated
    technologies = Column(Text, nullable=False)  # semicolon-separated

    # Relationships
    faculty = relationship("FacultyExpertise", back_populates="hei")
    students = relationship("StudentSkill", back_populates="hei")

    def __repr__(self):
        return f"<HEI {self.hei_id}: {self.name}>"


class FacultyExpertise(Base):
    __tablename__ = "faculty_expertise"

    id = Column(Integer, primary_key=True, index=True)
    faculty_id = Column(String(10), unique=True, index=True, nullable=False)
    hei_id = Column(String(10), ForeignKey("hei_profiles.hei_id"), nullable=False)
    name = Column(String(200), nullable=False)
    department = Column(String(200), nullable=False)
    expertise = Column(Text, nullable=False)  # semicolon-separated
    technologies = Column(Text, nullable=False)  # semicolon-separated

    # Relationships
    hei = relationship("HEIProfile", back_populates="faculty")

    def __repr__(self):
        return f"<Faculty {self.faculty_id}: {self.name}>"


class StudentSkill(Base):
    __tablename__ = "student_skills"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(String(10), unique=True, index=True, nullable=False)
    hei_id = Column(String(10), ForeignKey("hei_profiles.hei_id"), nullable=False)
    name = Column(String(200), nullable=False)
    department = Column(String(200), nullable=False)
    skills = Column(Text, nullable=False)  # semicolon-separated
    interests = Column(Text, nullable=False)  # semicolon-separated

    # Relationships
    hei = relationship("HEIProfile", back_populates="students")

    def __repr__(self):
        return f"<Student {self.student_id}: {self.name}>"


class IndustryProfile(Base):
    __tablename__ = "industry_profiles"

    id = Column(Integer, primary_key=True, index=True)
    industry_id = Column(String(10), unique=True, index=True, nullable=False)
    name = Column(String(200), nullable=False)
    domain = Column(String(200), nullable=False)
    technologies = Column(Text, nullable=False)  # semicolon-separated
    collaboration_types = Column(Text, nullable=False)  # semicolon-separated
    location = Column(String(100), nullable=False)


    def __repr__(self):
        return f"<Industry {self.industry_id}: {self.name}>"


# ─── Project (Module 13) ─────────────────────────────────────────────────────

PROJECT_STAGES = [
    "Challenge Submitted", "Validated", "AI Matching", "HEI Assigned",
    "Team Formed", "Industry Collaboration", "In Progress",
    "Community Feedback", "Impact Evaluation"
]


class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(String(12), unique=True, index=True, nullable=False)
    challenge_id = Column(String(10), ForeignKey("challenges.challenge_id"), nullable=False)
    title = Column(String(300), nullable=False)
    description = Column(Text, nullable=True)
    stage = Column(String(80), default="Challenge Submitted")  # Current lifecycle stage
    assigned_hei_id = Column(String(10), nullable=True)   # FK-like (soft link)
    lead_faculty_id = Column(String(10), nullable=True)
    industry_partner_id = Column(String(10), nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    milestones = relationship("Milestone", back_populates="project", cascade="all, delete-orphan")
    team_members = relationship("TeamMember", back_populates="project", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Project {self.project_id}: {self.title}>"


class Milestone(Base):
    __tablename__ = "milestones"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(String(12), ForeignKey("projects.project_id"), nullable=False)
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    due_date = Column(String(20), nullable=True)          # ISO date string
    status = Column(String(30), default="Pending")        # Pending | In Progress | Completed
    deliverable = Column(Text, nullable=True)

    project = relationship("Project", back_populates="milestones")
    tasks = relationship("ProjectTask", back_populates="milestone", cascade="all, delete-orphan")


class ProjectTask(Base):
    __tablename__ = "project_tasks"

    id = Column(Integer, primary_key=True, index=True)
    milestone_id = Column(Integer, ForeignKey("milestones.id"), nullable=False)
    title = Column(String(200), nullable=False)
    assigned_to = Column(String(200), nullable=True)
    status = Column(String(30), default="Pending")        # Pending | In Progress | Done
    due_date = Column(String(20), nullable=True)
    created_at = Column(DateTime, server_default=func.now())

    milestone = relationship("Milestone", back_populates="tasks")


class TeamMember(Base):
    __tablename__ = "team_members"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(String(12), ForeignKey("projects.project_id"), nullable=False)
    name = Column(String(200), nullable=False)
    role = Column(String(100), nullable=False)            # Faculty Mentor | Developer | Analyst | etc.
    entity_id = Column(String(10), nullable=True)         # faculty_id or student_id
    entity_type = Column(String(20), nullable=True)       # "faculty" | "student"

    project = relationship("Project", back_populates="team_members")


class CollaborationRequest(Base):
    __tablename__ = "collaboration_requests"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(String(12), ForeignKey("projects.project_id"), nullable=False)
    hei_id = Column(String(10), nullable=False)
    industry_id = Column(String(10), nullable=False)
    message = Column(Text, nullable=True)
    status = Column(String(30), default="Pending")  # Pending | Accepted | Rejected
    created_at = Column(DateTime, server_default=func.now())

    project = relationship("Project")


# ─── Impact Report (Module 15) ───────────────────────────────────────────────

class ImpactReport(Base):
    __tablename__ = "impact_reports"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(String(12), ForeignKey("projects.project_id"), nullable=False)
    beneficiaries = Column(Integer, default=0)
    cost_reduction_pct = Column(Float, default=0.0)      # % cost saved
    time_saved_hours = Column(Integer, default=0)
    adoption_rate_pct = Column(Float, default=0.0)
    is_scalable = Column(Boolean, default=False)
    is_sustainable = Column(Boolean, default=False)
    notes = Column(Text, nullable=True)
    impact_score = Column(Float, default=0.0)            # Computed weighted score 0-100
    created_at = Column(DateTime, server_default=func.now())


# ─── Notification (Module 17) ────────────────────────────────────────────────

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)  # None = broadcast
    title = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String(50), default="info")            # info | success | warning | alert
    is_read = Column(Boolean, default=False)
    related_id = Column(String(20), nullable=True)       # challenge_id or project_id
    created_at = Column(DateTime, server_default=func.now())
