from fastapi import FastAPI, HTTPException

from app.services.optimizer import OptimizationRequest, OptimizationResult, optimize_visits

app = FastAPI(title="Nurse Automation API")


@app.get("/health")
def health_check() -> dict:
    return {"status": "ok"}


@app.post("/optimize", response_model=OptimizationResult)
def optimize_routes(payload: OptimizationRequest) -> OptimizationResult:
    try:
        return optimize_visits(payload.visits)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
