from fastapi import FastAPI

from app.services.optimizer import OptimizationRequest, OptimizationResult

app = FastAPI(title="Nurse Automation API")


@app.get("/health")
def health_check() -> dict:
    return {"status": "ok"}


@app.post("/optimize", response_model=OptimizationResult)
def optimize_routes(payload: OptimizationRequest) -> OptimizationResult:
    return OptimizationResult(
        routes=[
            {
                "nurse_id": "nurse-1",
                "stops": payload.visits,
                "total_minutes": 0
            }
        ],
        unassigned=[]
    )
