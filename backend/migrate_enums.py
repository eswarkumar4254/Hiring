from app.db.session import SessionLocal
from app.db.models.models import User, Tenant, Application
from sqlalchemy import text

def migrate_to_lowercase():
    db = SessionLocal()
    try:
        # Convert to VARCHAR first to avoid ENUM strictness
        print("Converting columns to VARCHAR and lowercasing...")
        
        # User Table
        db.execute(text("ALTER TABLE \"user\" ALTER COLUMN role TYPE VARCHAR"))
        db.execute(text("UPDATE \"user\" SET role = LOWER(role)"))
        
        # Application Table
        db.execute(text("ALTER TABLE application ALTER COLUMN status TYPE VARCHAR"))
        db.execute(text("UPDATE application SET status = LOWER(status)"))
        
        # Tenant Table (already VARCHAR, but ensure lowercase)
        db.execute(text("UPDATE tenant SET tenant_type = LOWER(tenant_type)"))
        
        db.commit()
        print("Migration completed successfully.")
    except Exception as e:
        db.rollback()
        print(f"Migration failed: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    migrate_to_lowercase()
