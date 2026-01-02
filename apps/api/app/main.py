from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.services.optimizer import OptimizationRequest, OptimizationResult, optimize_visits

app = FastAPI(title="Nurse Automation API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health_check() -> dict:
    return {"status": "ok"}


@app.post("/optimize", response_model=OptimizationResult)
def optimize_routes(payload: OptimizationRequest) -> OptimizationResult:
    try:
        return optimize_visits(payload.visits)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
