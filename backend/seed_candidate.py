from app.db.session import SessionLocal
from app.db.models.models import User, UserRole, Candidate
from app.core.security import get_password_hash

db = SessionLocal()
email = "candidate@triveda.ai"
user = db.query(User).filter(User.email == email).first()

if not user:
    user = User(
        email=email,
        full_name="Candidate Test",
        hashed_password=get_password_hash("password123"),
        role=UserRole.CANDIDATE,
        tenant_id=5, # educational tenant
        must_reset_password=False
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    print(f"User {email} created")
else:
    user.hashed_password = get_password_hash("password123")
    user.tenant_id = 5
    user.must_reset_password = False
    db.commit()
    print(f"User {email} updated")

# Create Candidate profile if not exists
candidate = db.query(Candidate).filter(Candidate.user_id == user.id).first()
if not candidate:
    candidate = Candidate(
        user_id=user.id,
        resume_url="https://iona-test.s3.amazonaws.com/resumes/test.pdf",
        parsed_data={"skills": ["English", "Communication"], "experience": []},
        skills=["English", "Communication"],
        experience_years=2.0
    )
    db.add(candidate)
    db.commit()
    print(f"Candidate profile for {email} created")
else:
    print(f"Candidate profile for {email} already exists")

db.close()
