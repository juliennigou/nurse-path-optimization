import os

import httpx
from pydantic import BaseModel


class Coordinate(BaseModel):
    latitude: float
    longitude: float


class RouteRequest(BaseModel):
    coordinates: list[Coordinate]


class RouteResponse(BaseModel):
    path: list[tuple[float, float]]


async def fetch_route(request: RouteRequest) -> RouteResponse:
    base_url = os.getenv("OSRM_BASE_URL", "https://router.project-osrm.org").rstrip("/")
    if len(request.coordinates) < 2:
        return RouteResponse(path=[])

    coordinates = ";".join(
        f"{coord.longitude},{coord.latitude}" for coord in request.coordinates
    )
    url = f"{base_url}/route/v1/driving/{coordinates}"

    try:
        async with httpx.AsyncClient(timeout=10, headers={"User-Agent": "nurse-automation"}) as client:
            response = await client.get(
                url, params={"overview": "full", "geometries": "geojson"}
            )
            response.raise_for_status()
            data = response.json()
    except httpx.HTTPStatusError as error:
        raise RuntimeError(
            f"routing provider error: {error.response.status_code} {error.response.text}"
        ) from error
    except httpx.RequestError as error:
        raise RuntimeError(f"routing provider request failed: {error}") from error

    geometry = data["routes"][0]["geometry"]["coordinates"]
    path = [(lat, lon) for lon, lat in geometry]
    return RouteResponse(path=path)
