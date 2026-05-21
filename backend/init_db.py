from app.db.base_class import Base
from app.db.session import engine
from app.db.models.models import User, Tenant, Job, Candidate, Application, Interview, AuditLog, Feature, CreditTransaction
import logging

# Ensure models are imported so they are registered with Base.metadata
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def init_db():
    logger.info("Creating database tables...")
    Base.metadata.create_all(bind=engine)
    logger.info("Tables created successfully.")

if __name__ == "__main__":
    init_db()
