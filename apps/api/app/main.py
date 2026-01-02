from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

from app.services.optimizer import OptimizationRequest, OptimizationResult, optimize_visits
from app.services.routing import RouteRequest, RouteResponse, fetch_route

load_dotenv()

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


@app.post("/route", response_model=RouteResponse)
async def route_path(payload: RouteRequest) -> RouteResponse:
    try:
        return await fetch_route(payload)
    except RuntimeError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
