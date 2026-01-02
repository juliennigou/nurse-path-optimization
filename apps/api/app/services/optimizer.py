from typing import Literal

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


class Route(BaseModel):
    nurse_id: str
    stops: list[ScheduledVisit]
    total_minutes: int


class OptimizationRequest(BaseModel):
    visits: list[Visit]


class OptimizationResult(BaseModel):
    routes: list[Route]
    unassigned: list[Visit]


def resolve_window(visit: Visit) -> tuple[int, int] | None:
    if visit.time_window == "morning":
        return 8 * 60, 12 * 60
    if visit.time_window == "afternoon":
        return 12 * 60, 17 * 60
    if visit.time_window == "fixed" and visit.window_start is not None and visit.window_end is not None:
        return visit.window_start, visit.window_end
    return None


def optimize_visits(visits: list[Visit]) -> OptimizationResult:
    current_time = 8 * 60
    scheduled: list[ScheduledVisit] = []
    unassigned: list[Visit] = []

    for visit in visits:
        window = resolve_window(visit)
        start_time = current_time
        if window:
            start_time = max(start_time, window[0])
            if start_time + visit.service_minutes > window[1]:
                unassigned.append(visit)
                continue

        end_time = start_time + visit.service_minutes
        scheduled.append(
            ScheduledVisit(visit=visit, start_minute=start_time, end_minute=end_time)
        )
        current_time = end_time

    if visits and len(unassigned) == len(visits):
        raise ValueError("no feasible visits")

    total_minutes = sum(item.visit.service_minutes for item in scheduled)
    routes = []
    if scheduled:
        routes.append(Route(nurse_id="nurse-1", stops=scheduled, total_minutes=total_minutes))

    return OptimizationResult(routes=routes, unassigned=unassigned)
