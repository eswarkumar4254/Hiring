"""
main.py — Standalone FastAPI application for the Question Generation System
===========================================================================
Runs independently on port 8500.
Does NOT import anything from the main Proctor360 backend.

Start with (from this folder):
    uvicorn main:app --host 0.0.0.0 --port 8500 --reload
"""
from __future__ import annotations

import logging
import sys
import os

# ── Make sure this directory is on sys.path so absolute imports work ──────────
sys.path.insert(0, os.path.dirname(__file__))

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config.settings import get_settings
from core.security import hash_password
from db.database import Base, SessionLocal, engine
from db import models  # noqa: F401 — registers all ORM tables
from db.models import Admin, Student
from routes import auth, admin, student

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("qgs")

settings = get_settings()

# ── FastAPI app ───────────────────────────────────────────────────────────────
app = FastAPI(
    title="Question Generation System API",
    version="1.0.0",
    description="Standalone AI-powered MCQ generation and exam management API.",
)

# ── CORS ──────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routes ────────────────────────────────────────────────────────────────────
app.include_router(auth.router,    prefix="/api")
app.include_router(admin.router,   prefix="/api")
app.include_router(student.router, prefix="/api")


# ── Health ────────────────────────────────────────────────────────────────────
@app.get("/api/health", tags=["health"])
def health():
    return {"status": "ok", "service": "question-generation-system"}


# ── DB + seed on startup ──────────────────────────────────────────────────────
@app.on_event("startup")
def startup():
    logger.info("Creating database tables…")
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        if not db.query(Admin).filter(Admin.email == settings.admin_email).first():
            db.add(Admin(
                email=settings.admin_email,
                password_hash=hash_password(settings.admin_password),
            ))
            logger.info("Seeded admin: %s", settings.admin_email)

        demo = "student@qgs.local"
        if not db.query(Student).filter(Student.email == demo).first():
            db.add(Student(
                email=demo,
                password_hash=hash_password("Student123!"),
                full_name="Demo Student",
            ))
            logger.info("Seeded student: %s", demo)

        db.commit()
    except Exception as exc:
        logger.warning("Startup seed error: %s", exc)
        db.rollback()
    finally:
        db.close()

    logger.info("✅ QGS API ready → http://localhost:8500")
    logger.info("   Docs  → http://localhost:8500/docs")
    logger.info("   Admin:   %s / %s", settings.admin_email, settings.admin_password)
    logger.info("   Student: student@qgs.local / Student123!")


@app.get("/")
def root():
    return {"message": "QGS API running · Docs: /docs"}
