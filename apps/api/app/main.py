from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

import os

from app.services.optimizer import OptimizationRequest, OptimizationResult, optimize_visits
from app.services.routing import RouteRequest, RouteResponse, fetch_route
from app.services.traffic import travel_time_minutes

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
async def optimize_routes(payload: OptimizationRequest) -> OptimizationResult:
    api_key = os.getenv("TOMTOM_API_KEY")
    try:
        if api_key:
            return await optimize_visits(
                payload.visits,
                lambda origin, destination: travel_time_minutes(
                    origin, destination, api_key
                )
            )
        return await optimize_visits(payload.visits)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    except RuntimeError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error


@app.post("/route", response_model=RouteResponse)
async def route_path(payload: RouteRequest) -> RouteResponse:
    try:
        return await fetch_route(payload)
    except RuntimeError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error
