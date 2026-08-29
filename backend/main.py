import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from database import init_db
from routers import health, stats, challenges, hei, faculty, students, industry, auth, matching
from routers import analysis, priority, duplicates, validation
from routers import blueprint, projects, impact, notifications

# Create FastAPI app
app = FastAPI(
    title="SIH Jharkhand Innovation Platform",
    description="AI-powered platform connecting societal challenges with HEIs, industry, and government in Jharkhand",
    version="2.0.0",
)

# CORS middleware - allow frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ],
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1)(:\d+)?",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve uploaded files
UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

# Include routers
app.include_router(health.router)
app.include_router(stats.router)
app.include_router(auth.router)
app.include_router(challenges.router)
app.include_router(hei.router)
app.include_router(faculty.router)
app.include_router(students.router)
app.include_router(industry.router)
app.include_router(matching.router)
# Modules 5-8
app.include_router(analysis.router)
app.include_router(priority.router)
app.include_router(duplicates.router)
app.include_router(validation.router)
# Modules 12-17
app.include_router(blueprint.router)
app.include_router(projects.router)
app.include_router(impact.router)
app.include_router(notifications.router)


@app.on_event("startup")
def on_startup():
    """Initialize database on startup."""
    init_db()


@app.get("/")
def root():
    return {
        "message": "SIH Jharkhand Innovation Platform API",
        "docs": "/docs",
        "health": "/health",
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000, reload=False)
