from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Dict, Any, List

from app.services.ai.copilot import ai_copilot
from app.services.ai.analytics_engine import get_analytics_engine
from app.db.session import get_db
from app.db.models.models import Job, Candidate, Application
from app.schemas.schemas import GenerateQuestionsRequest

router = APIRouter()

@router.post("/generate-jd")
async def generate_jd(title: str, requirements: str):
    try:
        jd = await ai_copilot.generate_job_description(title, requirements)
        return {"job_description": jd}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/generate-questions")
async def generate_questions(request: GenerateQuestionsRequest):
    try:
        questions = await ai_copilot.generate_interview_questions(
            request.title, 
            request.skills, 
            request.experience
        )
        return {"questions": questions}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/summarize-candidate/{candidate_id}")
async def summarize_candidate(candidate_id: int, db: Session = Depends(get_db)):
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    
    try:
        summary = await ai_copilot.summarize_candidate(candidate.parsed_data)
        return {"summary": summary}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/hiring-recommendation/{application_id}")
async def get_hiring_recommendation(application_id: int, db: Session = Depends(get_db)):
    application = db.query(Application).filter(Application.id == application_id).first()
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
        
    match_score = application.match_score or 0.0
    analysis = application.ai_analysis or {}
    
    try:
        recommendation = await ai_copilot.suggest_hiring_decision(match_score, analysis)
        return {"recommendation": recommendation}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/analytics")
async def get_analytics(db: Session = Depends(get_db)):
    engine = get_analytics_engine(db)
    return engine.get_dashboard_metrics()
