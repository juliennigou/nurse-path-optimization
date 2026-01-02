from typing import Awaitable, Callable, Literal

from pydantic import BaseModel, Field, model_validator


TimeWindow = Literal["morning", "afternoon", "fixed"]


class Visit(BaseModel):
    id: str
    patient_name: str
    address: str
    latitude: float | None = None
    longitude: float | None = None
    service_minutes: int = Field(gt=0)
    time_window: TimeWindow | None = None
    window_start: int | None = None
    window_end: int | None = None

    @model_validator(mode="after")
    def validate_time_window(self) -> "Visit":
        if self.time_window == "fixed":
            if self.window_start is None or self.window_end is None:
                raise ValueError("fixed time window requires window_start and window_end")
            if self.window_end <= self.window_start:
                raise ValueError("window_end must be after window_start")
        return self


class ScheduledVisit(BaseModel):
    visit: Visit
    start_minute: int
    end_minute: int
    travel_minutes_from_previous: int | None = None


class Route(BaseModel):
    nurse_id: str
    stops: list[ScheduledVisit]
    total_minutes: int


class OptimizationRequest(BaseModel):
    visits: list[Visit]


class OptimizationResult(BaseModel):
    routes: list[Route]
    unassigned: list[Visit]
    traffic_provider: str | None = None
    traffic_status: str | None = None


TravelTimeProvider = Callable[[Visit, Visit], Awaitable[int | None]]


def resolve_window(visit: Visit) -> tuple[int, int] | None:
    if visit.time_window == "morning":
        return 8 * 60, 12 * 60
    if visit.time_window == "afternoon":
        return 12 * 60, 17 * 60
    if visit.time_window == "fixed" and visit.window_start is not None and visit.window_end is not None:
        return visit.window_start, visit.window_end
    return None


async def optimize_visits(
    visits: list[Visit],
    travel_time_provider: TravelTimeProvider | None = None
) -> OptimizationResult:
    current_time = 8 * 60
    scheduled: list[ScheduledVisit] = []
    unassigned: list[Visit] = []
    total_travel_minutes = 0
    previous_visit: Visit | None = None
    travel_minutes_from_previous: int | None = None

    for visit in visits:
        travel_minutes_from_previous = None
        if previous_visit and travel_time_provider:
            travel_minutes = await travel_time_provider(previous_visit, visit)
            if travel_minutes is not None:
                current_time += travel_minutes
                total_travel_minutes += travel_minutes
                travel_minutes_from_previous = travel_minutes
        window = resolve_window(visit)
        start_time = current_time
        if window:
            start_time = max(start_time, window[0])
            if start_time + visit.service_minutes > window[1]:
                unassigned.append(visit)
                continue

        end_time = start_time + visit.service_minutes
        scheduled.append(
            ScheduledVisit(
                visit=visit,
                start_minute=start_time,
                end_minute=end_time,
                travel_minutes_from_previous=travel_minutes_from_previous
            )
        )
        current_time = end_time
        previous_visit = visit

    if visits and len(unassigned) == len(visits):
        raise ValueError("no feasible visits")

    total_minutes = sum(item.visit.service_minutes for item in scheduled)
    total_minutes += total_travel_minutes
    routes = []
    if scheduled:
        routes.append(Route(nurse_id="nurse-1", stops=scheduled, total_minutes=total_minutes))

    return OptimizationResult(routes=routes, unassigned=unassigned)
