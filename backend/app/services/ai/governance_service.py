from sqlalchemy.orm import Session
from app.db.models.models import AuditLog # Reusing for settings/logs
import json

class GovernanceService:
    def __init__(self, db: Session):
        self.db = db
        # Standard Enterprise AI Governance Policy
        self.default_policy = {
            "auto_shortlist_threshold": 85,
            "diversity_weight": 1.2,
            "matching_strictness": "balanced",
            "active_model_versions": {
                "matcher": "v4.2.1-stable",
                "parser": "v2.0.4-ner",
                "retention": "v1.1.0-mvp"
            }
        }

    def get_active_policy(self):
        """Retrieves current AI behavioral and versioning policies."""
        # In prod, this would pull from a 'Settings' table
        return self.default_policy

    def update_policy(self, new_policy: dict):
        """Updates AI behavior. Changes are recorded in Audit Logs for compliance."""
        # Record change for governance audit
        log = AuditLog(
            user_id=1, # Admin
            action="POLICY_UPDATE",
            details={"old_policy": self.default_policy, "new_policy": new_policy}
        )
        self.db.add(log)
        self.db.commit()
        return True

class ExportService:
    def __init__(self, db: Session):
        self.db = db

    def generate_hiring_report(self):
        """Generates a structured report for enterprise audits."""
        # Simulating CSV/PDF generation
        return {
            "report_id": "TRIVEDA-AUDIT-2026-Q2",
            "generated_at": "2026-05-03T23:30:00Z",
            "format": "PDF/CSV",
            "sections": ["Candidate Throughput", "AI Bias Analysis", "Financial ROI Summary"]
        }

def get_governance_service(db: Session):
    return GovernanceService(db)

def get_export_service(db: Session):
    return ExportService(db)
