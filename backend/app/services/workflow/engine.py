from sqlalchemy.orm import Session
from app.db.models.models import Application, ApplicationStatus, AuditLog
from typing import Any, Dict

class WorkflowEngine:
    def __init__(self, db: Session):
        self.db = db

    def transition_state(self, application_id: int, new_status: ApplicationStatus, user_id: int) -> Application:
        application = self.db.query(Application).filter(Application.id == application_id).first()
        if not application:
            raise Exception("Application not found")

        old_status = application.status
        application.status = new_status
        
        # Log the transition
        log = AuditLog(
            user_id=user_id,
            action=f"status_transition",
            resource_type="application",
            resource_id=application_id,
            details={
                "from": old_status,
                "to": new_status,
                "timestamp": str(application.updated_at)
            }
        )
        self.db.add(log)
        
        # Trigger background events
        self._trigger_events(application, old_status, new_status)
        
        self.db.commit()
        self.db.refresh(application)
        return application

    def _trigger_events(self, application: Application, old_status: str, new_status: str):
        # IF candidate shortlisted -> send notification
        if new_status == ApplicationStatus.SHORTLISTED:
            # Logic to enqueue notification task
            pass
        
        # IF offer accepted -> initiate onboarding
        if new_status == ApplicationStatus.HIRED:
            # Logic to start onboarding workflow
            pass

def get_workflow_engine(db: Session):
    return WorkflowEngine(db)
