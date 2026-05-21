from sqlalchemy.orm import Session
from app.db.session import SessionLocal
from app.db.models.models import User, UserRole, Tenant, Candidate
from app.core.security import get_password_hash

def seed_users():
    db = SessionLocal()
    
    # Create a default tenant if not exists
    tenant = db.query(Tenant).filter(Tenant.name == "IONA Global").first()
    if not tenant:
        tenant = Tenant(name="IONA Global", domain="iona.core")
        db.add(tenant)
        db.commit()
        db.refresh(tenant)

    users = [
        {
            "email": "admin@iona.core",
            "password": "admin123",
            "full_name": "IONA Administrator",
            "role": UserRole.ADMIN,
            "is_superuser": True
        },
        {
            "email": "recruiter@iona.core",
            "password": "recruiter123",
            "full_name": "Senior Recruiter",
            "role": UserRole.RECRUITER,
            "is_superuser": False
        },
        {
            "email": "candidate@iona.core",
            "password": "candidate123",
            "full_name": "Arjun Kumar",
            "role": UserRole.CANDIDATE,
            "is_superuser": False
        }
    ]

    for user_data in users:
        user = db.query(User).filter(User.email == user_data["email"]).first()
        if not user:
            db_user = User(
                email=user_data["email"],
                hashed_password=get_password_hash(user_data["password"]),
                full_name=user_data["full_name"],
                role=user_data["role"],
                tenant_id=tenant.id,
                is_superuser=user_data["is_superuser"]
            )
            db.add(db_user)
            db.commit()
            db.refresh(db_user)
            
            # Create Candidate record if role is candidate
            if user_data["role"] == UserRole.CANDIDATE:
                candidate = Candidate(
                    user_id=db_user.id,
                    full_name=db_user.full_name,
                    skills=["Python", "FastAPI", "React"],
                    experience_years=5.0,
                    parsed_data={"skills": ["Python", "FastAPI", "React"]}
                )
                db.add(candidate)
                print(f"Created candidate profile for: {user_data['email']}")
            
            print(f"Created user: {user_data['email']}")
    
    # ── Seed a Default Job if none exists ──
    from app.db.models.models import Job
    job = db.query(Job).first()
    if not job:
        job = Job(
            title="Senior AI Engineer",
            description="Leading development of RAG pipelines and distributed training.",
            requirements="Python, PyTorch, Kubernetes",
            location="Remote",
            salary_range="$180k - $240k",
            tenant_id=tenant.id
        )
        db.add(job)
        db.commit()
        print("Created default job: Senior AI Engineer")

    db.commit()
    db.close()

if __name__ == "__main__":
    seed_users()
