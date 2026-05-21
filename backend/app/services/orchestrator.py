import logging
import time
from app.core.events import (
    event_dispatcher, 
    EVENT_CANDIDATE_UPLOADED, 
    EVENT_JOB_CREATED, 
    EVENT_CANDIDATE_SHORTLISTED,
    EVENT_OFFER_GENERATED
)
from app.services.ai.parser import resume_parser
from app.services.ai.matcher import candidate_matcher
from app.services.ai.copilot import ai_copilot
from app.db.session import SessionLocal
from app.db.models.models import Candidate, Application, Job, ApplicationStatus, AuditLog

logger = logging.getLogger(__name__)

class AIOrchestrator:
    def __init__(self):
        # Register event listeners
        event_dispatcher.subscribe(EVENT_CANDIDATE_UPLOADED, self.handle_candidate_upload)
        event_dispatcher.subscribe(EVENT_JOB_CREATED, self.handle_job_created)
        event_dispatcher.subscribe(EVENT_CANDIDATE_SHORTLISTED, self.handle_candidate_shortlisted)
        event_dispatcher.subscribe(EVENT_OFFER_GENERATED, self.handle_offer_generated)
        self.parser = resume_parser

    async def handle_candidate_upload(self, data: dict):
        """Triggered when a candidate uploads a resume."""
        candidate_id = data.get("candidate_id")
        resume_text = data.get("resume_text") or data.get("content")
        
        logger.info(f"Orchestrator: Processing candidate upload for ID {candidate_id}")
        
        # 1. Resume Parsing with Retry Logic & Fallback
        parsed_data = None
        for attempt in range(3):
            try:
                parsed_data = self.parser.parse(resume_text)
                if parsed_data: break
            except Exception as e:
                logger.warning(f"Parser attempt {attempt+1} failed: {e}")
                time.sleep(1)
        
        if not parsed_data:
            logger.error("Parser failed all retries. Using fallback semantic signatures.")
            parsed_data = {"skills": ["Unknown"], "experience": []}
        
        # 2. Update Database
        db = SessionLocal()
        try:
            candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
            if candidate:
                candidate.parsed_data = parsed_data
                candidate.skills = parsed_data.get("skills", [])
                db.commit()
                
                # 3. Trigger initial matching for all open jobs
                open_jobs = db.query(Job).filter(Job.status == "open").all()
                for job in open_jobs:
                    # Improved profile text for semantic matching
                    profile_text = f"Skills: {', '.join(parsed_data.get('skills', []))}. Summary: {parsed_data.get('summary', '')}"
                    match_result = candidate_matcher.compute_match(job.description, profile_text)
                    # Logic to link would go here
        except Exception as e:
            logger.error(f"Database sync failed in orchestrator: {e}")
        finally:
            db.close()

    async def handle_job_created(self, data: dict):
        """Triggered when a new job is created."""
        job_id = data.get("job_id")
        logger.info(f"Orchestrator: Processing job creation for ID {job_id}")
        
        db = SessionLocal()
        try:
            job = db.query(Job).filter(Job.id == job_id).first()
            if job:
                # Resilience: Match with existing candidates
                candidates = db.query(Candidate).all()
                for candidate in candidates:
                    parsed = candidate.parsed_data or {}
                    profile_text = f"Skills: {', '.join(parsed.get('skills', []))}. Summary: {parsed.get('summary', '')}"
                    match_result = candidate_matcher.compute_match(job.description, profile_text)
        except Exception as e:
            logger.error(f"Job sync failed in orchestrator: {e}")
        finally:
            db.close()

    async def handle_candidate_shortlisted(self, data: dict):
        """Triggered when a candidate is moved to shortlisted status."""
        application_id = data.get("application_id")
        logger.info(f"Orchestrator: Running Retention Prediction for Application {application_id}")
        # Call Retention Predictor logic here
        pass

    async def handle_candidate_rejected(self, data: dict):
        """Learning Loop: Captured rejected signal to adjust future matching weights."""
        application_id = data.get("application_id")
        logger.info(f"Orchestrator: Learning from REJECTION of Application {application_id}")
        # Logic to adjust model weights
        pass

    async def handle_offer_generated(self, data: dict):
        """Triggered when an offer is initiated."""
        application_id = data.get("application_id")
        logger.info(f"Orchestrator: Running Offer Strategy for Application {application_id}")
        pass

ai_orchestrator = AIOrchestrator()
