from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Any
from app.db.session import get_db
from app.services.ai.matcher import candidate_matcher
from app.db.models.models import Candidate, User, Application, Interview
from datetime import timedelta
from app.services.ai.analytics_engine import get_diagnostics_service, get_learning_engine, get_analytics_engine
from app.services.ai.governance_service import get_governance_service, get_export_service

router = APIRouter()

@router.post("/semantic-sourcing")
def semantic_sourcing(data: dict, db: Session = Depends(get_db)):
    query = data.get("query")
    if not query:
        raise HTTPException(status_code=400, detail="Query is required")
    
    # In a real system, we'd use vector search
    # For now, we'll use our matcher to score candidates against the query
    candidates = db.query(Candidate).all()
    results = []
    
    # Mock job for matching logic
    mock_job_description = query
    
    for cand in candidates:
        # Convert candidate data to text for semantic comparison
        profile_text = str(cand.parsed_data or "")
        score_data = candidate_matcher.compute_match(mock_job_description, profile_text)
        results.append({
            "id": cand.id,
            "name": cand.user.full_name,
            "role": (cand.parsed_data or {}).get("experience", [{}])[0].get("title", "Unknown"),
            "match": f"{int(score_data['match_score'])}%",
            "status": "Pool",
            "color": "var(--info)"
        })
    
    # Sort by score
    results.sort(key=lambda x: int(x["match"].replace("%", "")), reverse=True)
    
    return results

@router.get("/agent-status")
def get_agent_status(db: Session = Depends(get_db)):
    candidate_count = db.query(Candidate).count()
    app_count = db.query(Application).count()
    interview_count = db.query(Interview).count()
    
    parser_load = min(12 + (candidate_count * 2), 98)
    matcher_load = min(45 + (app_count * 3), 95)
    copilot_load = min(28 + (interview_count * 5), 90)
    retention_load = min(8 + (app_count * 1), 85)
    
    return [
        {"id": "parser", "name": "Resume Parser", "status": "active", "load": f"{parser_load}%"},
        {"id": "matcher", "name": "Matching Engine", "status": "active", "load": f"{matcher_load}%"},
        {"id": "copilot", "name": "AI Copilot", "status": "active", "load": f"{copilot_load}%"},
        {"id": "retention", "name": "Retention Predictor", "status": "active", "load": f"{retention_load}%"},
    ]

@router.get("/calendar")
def get_calendar(db: Session = Depends(get_db)):
    interviews = db.query(Interview).filter(Interview.status == "scheduled", Interview.scheduled_at != None).all()
    
    events = []
    for intv in interviews:
        cand_name = "Unknown Candidate"
        if intv.application and intv.application.candidate and intv.application.candidate.user:
            cand_name = intv.application.candidate.user.full_name
            
        start_time = intv.scheduled_at
        duration = intv.duration_minutes or 60
        end_time = start_time + timedelta(minutes=duration)
        
        events.append({
            "id": intv.id,
            "title": f"Technical Interview: {cand_name}",
            "start": start_time.isoformat(),
            "end": end_time.isoformat()
        })
        
    return events

@router.get("/diagnostics")
def get_diagnostics(db: Session = Depends(get_db)):
    service = get_diagnostics_service(db)
    return service.get_system_health()

@router.post("/applications/{application_id}/feedback")
def submit_feedback(application_id: int, data: dict, db: Session = Depends(get_db)):
    engine = get_learning_engine(db)
    success = engine.capture_feedback(
        application_id, 
        data.get("outcome", "unknown"), 
        data.get("feedback", "")
    )
    if not success:
        raise HTTPException(status_code=404, detail="Application not found")
    return {"status": "success"}

@router.get("/business-impact")
def get_business_impact(db: Session = Depends(get_db)):
    engine = get_analytics_engine(db)
    return engine.get_business_impact()

@router.get("/governance")
def get_governance(db: Session = Depends(get_db)):
    service = get_governance_service(db)
    return service.get_active_policy()

@router.post("/governance")
def update_governance(data: dict, db: Session = Depends(get_db)):
    service = get_governance_service(db)
    service.update_policy(data)
    return {"status": "success"}

@router.get("/export/hiring-report")
def export_report(db: Session = Depends(get_db)):
    service = get_export_service(db)
    return service.generate_hiring_report()
