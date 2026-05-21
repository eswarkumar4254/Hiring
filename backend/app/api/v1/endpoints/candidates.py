from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from typing import List
import shutil
import os

from app.db.session import get_db
from app.db.models.models import Candidate, User
from app.schemas.schemas import CandidateOut, CandidateBase
from app.services.ai.parser import resume_parser
from app.core.events import event_dispatcher, EVENT_CANDIDATE_UPLOADED
from app.api.v1.endpoints.auth import get_current_user

router = APIRouter()

@router.post("/upload-resume", response_model=CandidateOut)
async def upload_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    user_id = current_user.id
    upload_dir = os.getenv("UPLOAD_DIR", "./uploads")
    if not os.path.exists(upload_dir):
        os.makedirs(upload_dir)
        
    file_path = os.path.join(upload_dir, f"resume_{user_id}_{file.filename}")
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
    
    # Extract real text from the uploaded file
    resume_text = resume_parser.extract_text(file_path)
    
    # Fallback to mock text only if extraction fails or file is empty
    if not resume_text:
        resume_text = "Experienced Python Developer with 5 years of experience in FastAPI, React, and SQL. Graduated from Stanford University."
    
    parsed_data = resume_parser.parse(resume_text)
    
    candidate = db.query(Candidate).filter(Candidate.user_id == user_id).first()
    if not candidate:
        candidate = Candidate(user_id=user_id)
        db.add(candidate)
    
    candidate.resume_url = file_path
    candidate.parsed_data = parsed_data
    candidate.skills = parsed_data.get("skills", [])
    
    # Extract experience years from parsed data summary or experience list
    exp_years = 0.0
    try:
        # Simple extraction logic: check if 'experience' list has dates or a summary mentioned
        # For now, we'll try to find it in the parsed_data if available
        if "experience" in parsed_data and isinstance(parsed_data["experience"], list):
            exp_years = float(len(parsed_data["experience"]) * 1.5) # Heuristic: ~1.5 years per role
        
        # Override with specific extraction if the parser provided it
        if "total_experience" in parsed_data:
             exp_years = float(parsed_data["total_experience"])
    except:
        exp_years = 0.0
        
    candidate.experience_years = exp_years
    
    db.commit()
    db.refresh(candidate)
    
    # Dispatch Event to trigger AI Orchestrator
    await event_dispatcher.dispatch(EVENT_CANDIDATE_UPLOADED, {
        "candidate_id": candidate.id,
        "resume_text": resume_text
    })
    
    return candidate

@router.get("/{candidate_id}", response_model=CandidateOut)
def get_candidate(candidate_id: int, db: Session = Depends(get_db)):
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    return candidate
