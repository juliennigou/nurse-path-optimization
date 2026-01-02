from pydantic import BaseModel


class MatrixRequest(BaseModel):
    coordinates: list[tuple[float, float]]


class MatrixResult(BaseModel):
    durations: list[list[int]]


class MatrixProvider:
    def lookup(self, request: MatrixRequest) -> MatrixResult:
        raise NotImplementedError
