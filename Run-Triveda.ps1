# D:\Triveda\Run-Triveda.ps1
Write-Host "[INFO] Starting Triveda Enterprise Platform..." -ForegroundColor Cyan
 
# 1. Start Main Frontend (Vite)
Write-Host "[FRONTEND] Starting Frontend (Vite)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "npm run dev"
 
# 2. Start Backend API Server (FastAPI)
Write-Host "[BACKEND] Starting FastAPI Backend..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd backend; .\venv\Scripts\activate; python -m app.main"
 
# 3. Start Video Signaling Service
Write-Host "[VIDEO] Starting Video Service..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd video-service; npm run dev"
 
Write-Host "[SUCCESS] All services initialized in separate windows." -ForegroundColor Green
