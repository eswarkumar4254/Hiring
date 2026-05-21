from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List

from app.db.session import get_db
from app.db.models.models import Application, Job, Candidate, ApplicationStatus
from app.schemas.schemas import ApplicationOut, ApplicationBase
from app.services.ai.matcher import candidate_matcher
from app.services.workflow.engine import get_workflow_engine
from app.api.v1.endpoints.auth import get_current_user, User

router = APIRouter()

@router.post("/", response_model=ApplicationOut)
def apply_to_job(app_in: ApplicationBase, db: Session = Depends(get_db)):
    # Check if already applied
    existing = db.query(Application).filter(
        Application.job_id == app_in.job_id,
        Application.candidate_id == app_in.candidate_id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Already applied to this job")

    job = db.query(Job).filter(Job.id == app_in.job_id).first()
    candidate = db.query(Candidate).filter(Candidate.id == app_in.candidate_id).first()
    
    if not job or not candidate:
        raise HTTPException(status_code=404, detail="Job or Candidate not found")

    # Real AI Matching
    match_result = candidate_matcher.compute_match(job.description, str(candidate.parsed_data))
    
    db_application = Application(
        job_id=app_in.job_id,
        candidate_id=app_in.candidate_id,
        status=ApplicationStatus.APPLIED,
        match_score=match_result["match_score"],
        ai_analysis=match_result
    )
    db.add(db_application)
    db.commit()
    db.refresh(db_application)
    return db_application

@router.patch("/{application_id}/status")
def update_application_status(
    application_id: int, 
    new_status: ApplicationStatus, 
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id = current_user.id
    workflow = get_workflow_engine(db)
    try:
        application = workflow.transition_state(application_id, new_status, user_id)
        return application
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
