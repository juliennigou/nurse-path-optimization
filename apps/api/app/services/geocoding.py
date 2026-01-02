from pydantic import BaseModel


class GeocodeRequest(BaseModel):
    address: str


class GeocodeResult(BaseModel):
    latitude: float
    longitude: float
    formatted_address: str


class GeocodingProvider:
    def geocode(self, request: GeocodeRequest) -> GeocodeResult:
        raise NotImplementedError
