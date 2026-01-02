import math
from typing import Awaitable, Callable

import httpx

from app.services.optimizer import Visit


TravelTimeProvider = Callable[[Visit, Visit], Awaitable[int | None]]


async def travel_time_minutes(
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

    async with httpx.AsyncClient(timeout=10) as client:
        response = await client.get(
            url,
            params={"traffic": "true", "routeType": "fastest", "key": api_key}
        )
        try:
            response.raise_for_status()
        except httpx.HTTPStatusError as error:
            raise RuntimeError(
                f"traffic provider error: {error.response.status_code} {error.response.text}"
            ) from error

    data = response.json()
    travel_seconds = data["routes"][0]["summary"]["travelTimeInSeconds"]
    return math.ceil(travel_seconds / 60)
