from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified
from typing import List
from app.db.session import get_db
from app.db.models.models import User, Feature, CreditTransaction
from app.schemas.schemas import UserOut # Assuming this exists or using a generic one
from pydantic import BaseModel
import razorpay
import os
import hmac
import hashlib

router = APIRouter()

# Initialize Razorpay Client
client = razorpay.Client(auth=(os.getenv("RAZORPAY_KEY_ID"), os.getenv("RAZORPAY_KEY_SECRET")))

class FeatureOut(BaseModel):
    id: str
    name: str
    description: str
    credit_cost_per_use: float
    monthly_subscription_credits: float
    category: str
    class Config:
        from_attributes = True

class CreditUpdate(BaseModel):
    email: str
    amount: float
    description: str

class FeatureToggle(BaseModel):
    email: str
    feature_id: str
    active: bool

@router.get("/features", response_model=List[FeatureOut])
def get_features(db: Session = Depends(get_db)):
    return db.query(Feature).all()

@router.get("/balance/{email}")
def get_balance(email: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == email.lower()).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    tenant_type = None
    if user.tenant:
        tenant_type = user.tenant.tenant_type

    return {
        "credits": user.credits, 
        "active_features": user.active_features,
        "role": user.role,
        "is_superuser": user.is_superuser,
        "tenant_id": user.tenant_id,
        "tenant_type": tenant_type,
        "must_reset_password": user.must_reset_password
    }

@router.post("/credits/update")
def update_credits(data: CreditUpdate, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email.lower()).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    user.credits += data.amount
    transaction = CreditTransaction(
        user_id=user.id,
        amount=data.amount,
        transaction_type="purchase" if data.amount > 0 else "usage",
        description=data.description
    )
    db.add(transaction)
    db.commit()
    return {"message": "Credits updated", "new_balance": user.credits}

@router.post("/features/toggle")
def toggle_feature(data: FeatureToggle, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email.lower()).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    current_features = list(user.active_features) if user.active_features else []
    if data.active:
        if data.feature_id not in current_features:
            current_features.append(data.feature_id)
    else:
        if data.feature_id in current_features:
            current_features.remove(data.feature_id)
    
    user.active_features = current_features
    flag_modified(user, 'active_features')  # Force SQLAlchemy to detect JSON mutation
    db.commit()
    return {"message": "Feature toggled", "active_features": user.active_features}

@router.get("/transactions/{email}")
def get_transactions(email: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == email.lower()).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return db.query(CreditTransaction).filter(CreditTransaction.user_id == user.id).order_by(CreditTransaction.timestamp.desc()).all()

# ── Razorpay Integration ──

class OrderCreate(BaseModel):
    amount: int # Amount in Paisa
    currency: str = "INR"

class PaymentVerify(BaseModel):
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str
    email: str
    amount_credits: float

@router.post("/razorpay/create-order")
def create_order(data: OrderCreate):
    try:
        order_data = {
            "amount": data.amount, # amount in the smallest currency unit
            "currency": data.currency,
            "payment_capture": 1 # auto-capture
        }
        order = client.order.create(data=order_data)
        return order
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/razorpay/verify-payment")
def verify_payment(data: PaymentVerify, db: Session = Depends(get_db)):
    # Verify signature
    params_dict = {
        'razorpay_order_id': data.razorpay_order_id,
        'razorpay_payment_id': data.razorpay_payment_id,
        'razorpay_signature': data.razorpay_signature
    }
    
    try:
        client.utility.verify_payment_signature(params_dict)
        
        # Signature verified, add credits to user
        user = db.query(User).filter(User.email == data.email.lower()).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        user.credits += data.amount_credits
        transaction = CreditTransaction(
            user_id=user.id,
            amount=data.amount_credits,
            transaction_type="purchase",
            description=f"Razorpay Purchase: {data.razorpay_payment_id}"
        )
        db.add(transaction)
        db.commit()
        
        return {"status": "Payment verified", "new_balance": user.credits}
    except Exception as e:
        raise HTTPException(status_code=400, detail="Payment verification failed")
from app.db.models.models import User, Feature, CreditTransaction, Tenant, TenantType
from app.schemas.schemas import UserOut, TenantOut

@router.get("/tenants/{tenant_id}", response_model=TenantOut)
def get_tenant(tenant_id: int, db: Session = Depends(get_db)):
    tenant = db.query(Tenant).filter(Tenant.id == tenant_id).first()
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")
    return tenant

@router.get("/tenants", response_model=List[TenantOut])
def get_all_tenants(db: Session = Depends(get_db)):
    return db.query(Tenant).all()


# ── Per-Tenant Feature Control (Educational CMS) ──

EDU_FEATURES = [
    {
        "id": "smart-interview-prep",
        "name": "Smart Interview Prep",
        "description": "AI-powered interview coaching and practice sessions for students"
    },
    {
        "id": "secure-interview",
        "name": "Secure Interview",
        "description": "Proctored and tamper-resistant interview mode for assessments"
    }
]


class TenantFeatureToggle(BaseModel):
    feature_id: str
    active: bool


@router.get("/tenants/{tenant_id}/features")
def get_tenant_features(tenant_id: int, db: Session = Depends(get_db)):
    """
    Returns which Educational features are enabled for a tenant.
    A feature is considered ON if at least one candidate in the tenant has it.
    (More precisely: we check majority / any user — using 'any' for fast consensus.)
    """
    tenant = db.query(Tenant).filter(Tenant.id == tenant_id).first()
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")

    from app.db.models.models import UserRole
    candidates = db.query(User).filter(
        User.tenant_id == tenant_id,
        User.role == UserRole.CANDIDATE
    ).all()

    feature_states = {}
    for feat in EDU_FEATURES:
        if len(candidates) == 0:
            feature_states[feat["id"]] = False
        else:
            # Feature is ON if ANY candidate in this tenant has it enabled
            enabled = any(
                feat["id"] in (u.active_features or [])
                for u in candidates
            )
            feature_states[feat["id"]] = enabled

    return {
        "tenant_id": tenant_id,
        "tenant_name": tenant.name,
        "candidate_count": len(candidates),
        "features": feature_states,
        "available_features": EDU_FEATURES
    }


@router.post("/tenants/{tenant_id}/features/toggle")
def toggle_tenant_feature(tenant_id: int, data: TenantFeatureToggle, db: Session = Depends(get_db)):
    """
    Bulk-toggle a feature ON or OFF for all candidate-role users in a specific tenant.
    Only affects users of THIS tenant — full institute isolation.
    """
    tenant = db.query(Tenant).filter(Tenant.id == tenant_id).first()
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")

    # Validate feature ID
    valid_ids = {f["id"] for f in EDU_FEATURES}
    if data.feature_id not in valid_ids:
        raise HTTPException(status_code=400, detail=f"Unknown feature_id: {data.feature_id}")

    from app.db.models.models import UserRole
    candidates = db.query(User).filter(
        User.tenant_id == tenant_id,
        User.role == UserRole.CANDIDATE
    ).all()

    updated_count = 0
    for user in candidates:
        current = list(user.active_features) if user.active_features else []
        if data.active:
            if data.feature_id not in current:
                current.append(data.feature_id)
                user.active_features = current
                flag_modified(user, 'active_features')  # Force SQLAlchemy to detect JSON mutation
                updated_count += 1
        else:
            if data.feature_id in current:
                current.remove(data.feature_id)
                user.active_features = current
                flag_modified(user, 'active_features')  # Force SQLAlchemy to detect JSON mutation
                updated_count += 1

    db.commit()

    return {
        "message": f"Feature '{data.feature_id}' {'enabled' if data.active else 'disabled'} for {updated_count} student(s) in '{tenant.name}'",
        "tenant_id": tenant_id,
        "tenant_name": tenant.name,
        "feature_id": data.feature_id,
        "active": data.active,
        "users_updated": updated_count
    }
