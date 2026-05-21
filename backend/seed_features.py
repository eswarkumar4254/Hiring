from app.db.session import SessionLocal
from app.db.models.models import Feature

def seed_features():
    db = SessionLocal()
    
    features = [
        {
            "id": "ai-interview-realtime",
            "name": "Real-time AI Interview",
            "description": "Live 30-minute interview with high-fidelity AI persona.",
            "credit_cost_per_use": 20.0,
            "monthly_subscription_credits": 200.0,
            "category": "B2C"
        },
        {
            "id": "ai-interview-mock",
            "name": "Mock AI Interview",
            "description": "Unlimited practice sessions with AI feedback.",
            "credit_cost_per_use": 5.0,
            "monthly_subscription_credits": 50.0,
            "category": "B2C"
        },
        {
            "id": "resume-intelligence",
            "name": "Resume Deep Intelligence",
            "description": "Deep parsing and semantic skill mapping for resumes.",
            "credit_cost_per_use": 1.0,
            "monthly_subscription_credits": 30.0,
            "category": "B2B"
        },
        {
            "id": "shadow-copilot",
            "name": "Shadow Copilot",
            "description": "Live AI suggestions during recruiter-led interviews.",
            "credit_cost_per_use": 10.0,
            "monthly_subscription_credits": 100.0,
            "category": "B2B"
        },
        {
            "id": "integrity-shield",
            "name": "Integrity & Proctorship",
            "description": "Biometric and fraud detection during sessions.",
            "credit_cost_per_use": 2.0,
            "monthly_subscription_credits": 50.0,
            "category": "B2B"
        }
    ]

    for f_data in features:
        feature = db.query(Feature).filter(Feature.id == f_data["id"]).first()
        if not feature:
            db_feature = Feature(**f_data)
            db.add(db_feature)
            print(f"Seeded feature: {f_data['name']}")
        else:
            # Update existing
            for key, value in f_data.items():
                setattr(feature, key, value)
            print(f"Updated feature: {f_data['name']}")
    
    db.commit()
    db.close()

if __name__ == "__main__":
    seed_features()
