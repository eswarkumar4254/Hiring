from app.db.session import engine
from sqlalchemy import text

def sync_db():
    with engine.connect() as conn:
        print("Syncing 'user' table...")
        conn.execute(text('ALTER TABLE "user" ADD COLUMN IF NOT EXISTS parent_id INTEGER'))
        conn.execute(text('ALTER TABLE "user" ADD COLUMN IF NOT EXISTS must_reset_password BOOLEAN DEFAULT TRUE'))
        conn.execute(text('ALTER TABLE "user" ADD COLUMN IF NOT EXISTS profile_pic_url VARCHAR'))
        conn.execute(text("ALTER TABLE \"user\" ADD COLUMN IF NOT EXISTS biometric_status VARCHAR DEFAULT 'pending'"))
        conn.execute(text("ALTER TABLE \"user\" ADD COLUMN IF NOT EXISTS security_flags JSON DEFAULT '[]'"))
        
        print("Syncing 'tenant' table...")
        conn.execute(text("ALTER TABLE tenant ADD COLUMN IF NOT EXISTS tenant_type VARCHAR DEFAULT 'company'"))
        conn.execute(text("ALTER TABLE tenant ADD COLUMN IF NOT EXISTS recruiter_limit INTEGER DEFAULT 10"))
        conn.execute(text("ALTER TABLE tenant ADD COLUMN IF NOT EXISTS candidate_limit INTEGER DEFAULT 100"))
        
        conn.commit()
        print("Schema synchronization complete.")

if __name__ == "__main__":
    sync_db()
