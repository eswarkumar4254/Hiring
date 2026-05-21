from app.db.session import SessionLocal
from app.db.models.models import User, UserRole

def fix_reset_flags():
    db = SessionLocal()
    try:
        # Set must_reset_password = False for all non-candidates
        count = db.query(User).filter(User.role != UserRole.CANDIDATE).update({User.must_reset_password: False})
        db.commit()
        print(f"Updated {count} non-candidate users.")
    except Exception as e:
        print(f"Error: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    fix_reset_flags()
