from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks, File, UploadFile, Response
from pydantic import EmailStr
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from datetime import timedelta
import os
import secrets
import string
import csv
import io

from app.db.session import get_db
from app.db.models.models import User, Tenant, TenantType, UserRole, Candidate
from app.core.security import verify_password, get_password_hash, create_access_token
from app.schemas.schemas import Token, UserCreate, UserOut, TenantProvisionRequest, PasswordChangeRequest
from app.utils.email import send_credentials_email
from app.services.billing.excel_template_service import ExcelTemplateService
from app.services.s3_service import s3_service

router = APIRouter()

@router.post("/login", response_model=Token)
def login(db: Session = Depends(get_db), form_data: OAuth2PasswordRequestForm = Depends()):
    import logging
    logger = logging.getLogger(__name__)
    email_lower = form_data.username.lower()
    logger.info(f"Login attempt for: {email_lower}")
    
    user = db.query(User).filter(User.email == email_lower).first()
    if not user:
        logger.warning(f"User not found: {form_data.username}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    if not verify_password(form_data.password, user.hashed_password):
        logger.warning(f"Invalid password for: {form_data.username}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token_expires = timedelta(minutes=float(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", 60)))
    access_token = create_access_token(
        subject=user.email, expires_delta=access_token_expires
    )
    return {
        "access_token": access_token, 
        "token_type": "bearer",
        "user": {
            "email": user.email,
            "full_name": user.full_name,
            "role": user.role,
            "is_superuser": user.is_superuser,
            "must_reset_password": user.must_reset_password,
            "tenant_id": user.tenant_id,
            "profile_pic_url": user.profile_pic_url,
            "biometric_status": user.biometric_status,
            "security_flags": user.security_flags
        }
    }

from fastapi import Query
from fastapi.security import OAuth2PasswordBearer

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="api/v1/auth/login", auto_error=False)

async def get_token(
    token_header: str = Depends(oauth2_scheme),
    token_query: str = Query(None, alias="token")
):
    token = token_query if token_query else token_header
    if not token:
        raise HTTPException(status_code=401, detail="Token missing")
    return token

async def get_current_user(
    db: Session = Depends(get_db), 
    token: str = Depends(get_token)
) -> User:
    from jose import jwt
    from app.core.security import ALGORITHM
    try:
        payload = jwt.decode(token, os.getenv("SECRET_KEY", "secret"), algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise HTTPException(status_code=401, detail="Could not validate credentials")
    except Exception:
        raise HTTPException(status_code=401, detail="Could not validate credentials")
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user

@router.post("/provision-tenant", response_model=UserOut)
def provision_tenant(
    data: TenantProvisionRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not current_user.is_superuser:
        raise HTTPException(status_code=403, detail="Only Superadmins can provision tenants")
    
    # 1. Create Tenant
    db_tenant = Tenant(**data.tenant_in.dict())
    db.add(db_tenant)
    db.commit()
    db.refresh(db_tenant)
    
    # 2. Create Tenant Admin
    db_admin = User(
        email=data.admin_email.lower(),
        hashed_password=get_password_hash(data.admin_password),
        full_name=data.admin_full_name,
        role=UserRole.ADMIN,
        tenant_id=db_tenant.id,
        parent_id=current_user.id
    )
    db.add(db_admin)
    db.commit()
    db.refresh(db_admin)
    return db_admin

@router.post("/provision-user", response_model=UserOut)
def provision_user(
    user_in: UserCreate, 
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Only Admins can provision users")
    
    tenant = db.query(Tenant).filter(Tenant.id == current_user.tenant_id).first()
    if not tenant:
        raise HTTPException(status_code=404, detail="Tenant not found")

    # Auto-generate password
    temp_password = "".join(secrets.choice(string.ascii_letters + string.digits) for _ in range(10))
    hashed_password = get_password_hash(temp_password)

    # 1. Enforcement Logic
    if user_in.role == UserRole.RECRUITER:
        if tenant.tenant_type != TenantType.COMPANY:
            raise HTTPException(status_code=400, detail="Educational organisations cannot have recruiters")
        
        recruiter_count = db.query(User).filter(User.tenant_id == tenant.id, User.role == UserRole.RECRUITER).count()
        if recruiter_count >= tenant.recruiter_limit:
            raise HTTPException(status_code=400, detail="Recruiter limit reached")

    if user_in.role == UserRole.CANDIDATE:
        candidate_count = db.query(User).filter(User.tenant_id == tenant.id, User.role == UserRole.CANDIDATE).count()
        if candidate_count >= tenant.candidate_limit:
            raise HTTPException(status_code=400, detail="Candidate limit reached")

    # 2. Create User
    db_user = User(
        email=user_in.email.lower(),
        hashed_password=hashed_password,
        full_name=user_in.full_name,
        role=user_in.role,
        tenant_id=tenant.id,
        parent_id=current_user.id,
        must_reset_password=(user_in.role == UserRole.CANDIDATE)
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)

    # 3. Auto-provision Candidate Profile
    if db_user.role == UserRole.CANDIDATE:
        candidate = Candidate(user_id=db_user.id, skills=[], experience_years=0.0, parsed_data={})
        db.add(candidate)
        db.commit()

    # 4. Notify User
    background_tasks.add_task(send_credentials_email, db_user.email, db_user.full_name, temp_password)

    return db_user

@router.get("/excel-template")
@router.get("/csv-template")
def get_excel_template(
    db: Session = Depends(get_db), 
    current_user: User = Depends(get_current_user)
):
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Unauthorized")
    
    tenant = db.query(Tenant).filter(Tenant.id == current_user.tenant_id).first()
    candidate_count = db.query(User).filter(User.tenant_id == tenant.id, User.role == UserRole.CANDIDATE).count()
    remaining = max(0, tenant.candidate_limit - candidate_count)

    output = ExcelTemplateService.generate_candidate_template(tenant, remaining)
    
    return Response(
        content=output.getvalue(),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename=TRIVEDA_template_{tenant.name}.xlsx"}
    )

@router.post("/bulk-provision")
async def bulk_provision(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Unauthorized")
    
    tenant = db.query(Tenant).filter(Tenant.id == current_user.tenant_id).first()
    content = await file.read()
    
    try:
        meta, candidates_data = ExcelTemplateService.parse_candidate_template(content)
        
        # Security validation: Ensure organization_id matches
        if str(meta.get("organization_id")) != str(tenant.id):
            raise HTTPException(status_code=400, detail="Invalid template: Organization mismatch")
            
        candidate_count = db.query(User).filter(User.tenant_id == tenant.id, User.role == UserRole.CANDIDATE).count()
        remaining = tenant.candidate_limit - candidate_count
        
        if len(candidates_data) > remaining:
            raise HTTPException(status_code=400, detail=f"Bulk upload exceeds quota. Remaining: {remaining}")

        created_count = 0
        errors = []
        
        for i, row in enumerate(candidates_data, 2):
            if row.get("error"):
                errors.append(f"Row {i}: {row['error']}")
                continue
                
            email = row['email']
            # Check if user exists
            if db.query(User).filter(User.email == email.lower()).first():
                errors.append(f"Row {i}: User {email} already exists")
                continue

            temp_password = "".join(secrets.choice(string.ascii_letters + string.digits) for _ in range(10))
            db_user = User(
                email=email.lower(),
                hashed_password=get_password_hash(temp_password),
                full_name=row['name'],
                role=UserRole.CANDIDATE,
                tenant_id=tenant.id,
                parent_id=current_user.id,
                must_reset_password=True
            )
            db.add(db_user)
            db.commit()
            db.refresh(db_user)

            candidate = Candidate(user_id=db_user.id, skills=[], experience_years=0.0, parsed_data={})
            db.add(candidate)
            db.commit()

            background_tasks.add_task(send_credentials_email, db_user.email, db_user.full_name, temp_password)
            created_count += 1

        return {
            "message": f"Successfully provisioned {created_count} candidates.",
            "errors": errors if errors else None
        }
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        print(f"Excel Parse Error: {e}")
        raise HTTPException(status_code=500, detail="Failed to process Excel file")

@router.get("/users")
def get_users(
    db: Session = Depends(get_db), 
    tenant_id: int = None,
    current_user: User = Depends(get_current_user)
):
    if not current_user.is_superuser:
        # If not superadmin, force tenant_id to be their own
        tenant_id = current_user.tenant_id
        
    query = db.query(User)
    if tenant_id:
        query = query.filter(User.tenant_id == tenant_id)
    return query.all()

@router.post("/change-password")
async def change_password(
    data: PasswordChangeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    if not verify_password(data.current_password, current_user.hashed_password):
        raise HTTPException(status_code=400, detail="Incorrect current password")
    
    if data.new_password != data.confirm_password:
        raise HTTPException(status_code=400, detail="Passwords do not match")

    current_user.hashed_password = get_password_hash(data.new_password)
    current_user.must_reset_password = False
    db.add(current_user)
    db.commit()
    return {"message": "Password updated successfully"}

@router.post("/profile-pic")
async def upload_profile_pic(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    url = await s3_service.upload_profile_pic(file, current_user.email)
    if not url:
        raise HTTPException(status_code=500, detail="Failed to upload image")
    
    current_user.profile_pic_url = url
    db.add(current_user)
    db.commit()
    return {"url": url}

from pydantic import BaseModel
from app.services.ai.face_service import face_service

class IdentityMatchRequest(BaseModel):
    image: str
    profile_pic_url: str

class LivenessRequest(BaseModel):
    images: list[str]

@router.post("/match-identity")
async def match_identity(
    data: IdentityMatchRequest, 
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if not data.profile_pic_url:
        raise HTTPException(status_code=400, detail="Profile picture missing.")
    
    success, result = face_service.compare_face(data.image, data.profile_pic_url)
    
    if success:
        current_user.biometric_status = "matching" # Identity confirmed, waiting for liveness
        db.add(current_user)
        db.commit()
        return {"status": "success", "similarity": result}
    else:
        raise HTTPException(status_code=401, detail=result)

@router.post("/verify-liveness")
async def verify_liveness(
    data: LivenessRequest, 
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    import datetime
    from sqlalchemy.orm.attributes import flag_modified

    success, result = face_service.detect_liveness(data.images)
    
    if success:
        current_user.biometric_status = "verified"
        new_flag = {
            "type": "verification_success",
            "timestamp": datetime.datetime.now().isoformat(),
            "details": "Two-stage biometric handshake complete."
        }
    else:
        current_user.biometric_status = "flagged"
        new_flag = {
            "type": "malpractice_attempt",
            "timestamp": datetime.datetime.now().isoformat(),
            "details": f"Liveness violation: {result}"
        }

    if not current_user.security_flags: current_user.security_flags = []
    current_user.security_flags.append(new_flag)
    flag_modified(current_user, "security_flags")
    
    db.add(current_user)
    db.commit()

    if success:
        return {"status": "success", "message": "Identity and liveness verified."}
    else:
        raise HTTPException(status_code=401, detail=result)
