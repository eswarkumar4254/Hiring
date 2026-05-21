from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.db.session import get_db
from app.db.models.models import Job
from app.schemas.schemas import JobOut, JobCreate
from app.core.events import event_dispatcher, EVENT_JOB_CREATED
from app.api.v1.endpoints.auth import get_current_user, User

router = APIRouter()

@router.get("/", response_model=List[JobOut])
def list_jobs(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.is_superuser:
        return db.query(Job).all()
    return db.query(Job).filter(Job.tenant_id == current_user.tenant_id).all()

@router.post("/", response_model=JobOut)
async def create_job(job_in: JobCreate, db: Session = Depends(get_db)):
    db_job = Job(
        title=job_in.title,
        description=job_in.description,
        requirements=job_in.requirements,
        location=job_in.location,
        salary_range=job_in.salary_range,
        job_type=job_in.job_type,
        tenant_id=job_in.tenant_id
    )
    db.add(db_job)
    db.commit()
    db.refresh(db_job)
    
    # Dispatch Event to trigger AI Orchestrator
    await event_dispatcher.dispatch(EVENT_JOB_CREATED, {
        "job_id": db_job.id,
        "title": db_job.title,
        "description": db_job.description
    })
    
    return db_job

@router.get("/{job_id}", response_model=JobOut)
def get_job(job_id: int, db: Session = Depends(get_db)):
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job
