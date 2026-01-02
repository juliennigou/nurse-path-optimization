from pydantic import BaseModel


class Visit(BaseModel):
    id: str
    patient_name: str
    address: str
    service_minutes: int
    time_window: str | None = None


class Route(BaseModel):
    nurse_id: str
    stops: list[Visit]
    total_minutes: int


class OptimizationRequest(BaseModel):
    visits: list[Visit]


class OptimizationResult(BaseModel):
    routes: list[Route]
    unassigned: list[Visit]
