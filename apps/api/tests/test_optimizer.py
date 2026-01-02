from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_morning_window_schedules_visit():
    payload = {
        "visits": [
            {
                "id": "v1",
                "patient_name": "Alex",
                "address": "123 Main St",
                "service_minutes": 60,
                "time_window": "morning"
            }
        ]
    }

    response = client.post("/optimize", json=payload)

    assert response.status_code == 200
    stop = response.json()["routes"][0]["stops"][0]
    assert stop["start_minute"] >= 8 * 60
    assert stop["end_minute"] <= 12 * 60


def test_afternoon_window_schedules_visit():
    payload = {
        "visits": [
            {
                "id": "v1",
                "patient_name": "Sam",
                "address": "456 Elm St",
                "service_minutes": 45,
                "time_window": "afternoon"
            }
        ]
    }

    response = client.post("/optimize", json=payload)

    assert response.status_code == 200
    stop = response.json()["routes"][0]["stops"][0]
    assert stop["start_minute"] >= 12 * 60
    assert stop["end_minute"] <= 17 * 60


def test_fixed_window_requires_bounds():
    payload = {
        "visits": [
            {
                "id": "v1",
                "patient_name": "Taylor",
                "address": "789 Oak St",
                "service_minutes": 30,
                "time_window": "fixed"
            }
        ]
    }

    response = client.post("/optimize", json=payload)

    assert response.status_code == 422


def test_service_minutes_must_be_positive():
    payload = {
        "visits": [
            {
                "id": "v1",
                "patient_name": "Jordan",
                "address": "100 Pine St",
                "service_minutes": 0
            }
        ]
    }

    response = client.post("/optimize", json=payload)

    assert response.status_code == 422


def test_infeasible_visit_returns_error():
    payload = {
        "visits": [
            {
                "id": "v1",
                "patient_name": "Morgan",
                "address": "200 Cedar St",
                "service_minutes": 90,
                "time_window": "fixed",
                "window_start": 8 * 60,
                "window_end": 9 * 60
            }
        ]
    }

    response = client.post("/optimize", json=payload)

    assert response.status_code == 400
    assert response.json()["detail"] == "no feasible visits"
