from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from dotenv import find_dotenv, load_dotenv

import os

from app.services.optimizer import OptimizationRequest, OptimizationResult, optimize_visits
from app.services.routing import RouteRequest, RouteResponse, fetch_route
from app.services.traffic import build_traffic_provider

load_dotenv(find_dotenv())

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
    provider_name = os.getenv("TRAFFIC_PROVIDER", "tomtom")
    api_key = os.getenv("TRAFFIC_API_KEY")
    if api_key:
        api_key = api_key.strip().strip("'").strip('"')
    provider_name = provider_name.strip().lower()
    if not api_key and provider_name == "tomtom":
        api_key = os.getenv("TOMTOM_API_KEY")
    if not api_key and provider_name == "google":
        api_key = os.getenv("GOOGLE_MAPS_API_KEY") or os.getenv("GOOGLE_API_KEY")
    try:
        traffic_status = "disabled"
        provider = build_traffic_provider(provider_name, api_key)
        if provider:
            traffic_status = "enabled"
        elif provider_name in {"tomtom", "google"}:
            traffic_status = "missing_key"
        elif provider_name not in {"tomtom", "google", "none", "off", "disabled"}:
            traffic_status = "unsupported_provider"
        result = await optimize_visits(payload.visits, provider)
        return result.model_copy(
            update={
                "traffic_provider": provider_name if provider else None,
                "traffic_status": traffic_status
            }
        )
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
