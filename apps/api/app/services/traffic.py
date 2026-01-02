import math
from typing import Awaitable, Callable

import httpx

from app.services.optimizer import Visit


TravelTimeProvider = Callable[[Visit, Visit], Awaitable[int | None]]


def build_traffic_provider(provider: str, api_key: str | None) -> TravelTimeProvider | None:
    if not api_key:
        return None

    normalized = provider.lower()
    if normalized in {"none", "off", "disabled"}:
        return None
    if normalized == "tomtom":
        return lambda origin, destination: tomtom_travel_time_minutes(
            origin, destination, api_key
        )
    if normalized == "google":
        return lambda origin, destination: google_travel_time_minutes(
            origin, destination, api_key
        )
    return None


async def tomtom_travel_time_minutes(
    origin: Visit, destination: Visit, api_key: str
) -> int | None:
    if origin.latitude is None or origin.longitude is None:
        return None
    if destination.latitude is None or destination.longitude is None:
        return None

    origin_point = f"{origin.latitude},{origin.longitude}"
    destination_point = f"{destination.latitude},{destination.longitude}"
    url = (
        "https://api.tomtom.com/routing/1/calculateRoute/"
        f"{origin_point}:{destination_point}/json"
    )

    data = await fetch_json(
        url,
        params={"traffic": "true", "key": api_key}
    )
    travel_seconds = data["routes"][0]["summary"]["travelTimeInSeconds"]
    return math.ceil(travel_seconds / 60)


async def google_travel_time_minutes(
    origin: Visit, destination: Visit, api_key: str
) -> int | None:
    if origin.latitude is None or origin.longitude is None:
        return None
    if destination.latitude is None or destination.longitude is None:
        return None

    origin_point = f"{origin.latitude},{origin.longitude}"
    destination_point = f"{destination.latitude},{destination.longitude}"
    url = "https://maps.googleapis.com/maps/api/directions/json"

    data = await fetch_json(
        url,
        params={
            "origin": origin_point,
            "destination": destination_point,
            "departure_time": "now",
            "key": api_key
        }
    )
    legs = data["routes"][0]["legs"][0]
    duration = legs.get("duration_in_traffic", legs.get("duration"))
    travel_seconds = duration["value"]
    return math.ceil(travel_seconds / 60)


async def fetch_json(url: str, params: dict[str, str]) -> dict:
    async with httpx.AsyncClient(timeout=10) as client:
        response = await client.get(url, params=params)
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as error:
            if error.response.status_code == 403:
                raise RuntimeError(
                    "traffic provider error: 403 forbidden (check key scope or referrer/IP restrictions)"
                ) from error
            raise RuntimeError(
                f"traffic provider error: {error.response.status_code} {error.response.text}"
            ) from error

    return response.json()
