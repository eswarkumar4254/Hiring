from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os
from dotenv import load_dotenv

from app.api.v1.endpoints import auth, candidates, jobs, applications, ai, recruiter, candidate_ops, ai_operations, billing, lsrw, qgs
from app.services.orchestrator import ai_orchestrator # Initialize AI agents

load_dotenv()

app = FastAPI(
    title="TRIVEDA Enterprise AI Hiring System",
    description="Production-grade hiring automation with real AI parsing and matching.",
    version="2.0.0",
)

# Set all CORS enabled origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(auth.router, prefix="/api/v1/auth", tags=["Authentication"])
app.include_router(candidates.router, prefix="/api/v1/candidates", tags=["Candidates"])
app.include_router(jobs.router, prefix="/api/v1/jobs", tags=["Jobs"])
app.include_router(applications.router, prefix="/api/v1/applications", tags=["Applications"])
app.include_router(ai.router, prefix="/api/v1/ai", tags=["AI Engine"])
app.include_router(recruiter.router, prefix="/api/v1/recruiter", tags=["Recruiter Operations"])
app.include_router(candidate_ops.router, prefix="/api/v1/candidate", tags=["Candidate Operations"])
app.include_router(ai_operations.router, prefix="/api/v1/ai-ops", tags=["AI Advanced Operations"])
app.include_router(billing.router, prefix="/api/v1/billing", tags=["Billing & Feature Management"])
app.include_router(lsrw.router, prefix="/api/v1/lsrw", tags=["LSRW Assessment"])
app.include_router(qgs.router, prefix="/api/v1/qgs", tags=["Question Generator System"])

@app.get("/")
async def root():
    return {
        "message": "Welcome to TRIVEDA Enterprise API",
        "status": "online",
        "version": "2.0.0"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=5000)
