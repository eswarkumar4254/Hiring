from app.db.session import engine
from app.db.models.models import Base
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def migrate():
    logger.info("Creating QGS (MCQ) tables...")
    try:
        # This will create all tables defined in models.py that don't exist yet
        Base.metadata.create_all(bind=engine)
        logger.info("QGS tables created successfully.")
    except Exception as e:
        logger.error(f"Error creating tables: {e}")

if __name__ == "__main__":
    migrate()
