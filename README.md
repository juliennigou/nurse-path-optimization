# Nurse Automation Path

## Overview
Nurse Automation Path is an MVP planner for coordinating home care visits. It includes:
- A Next.js UI for building routes and visualizing stops on a map.
- A FastAPI backend that validates visit windows, schedules visits, and calls routing/traffic providers.

## Project Structure
- `apps/web/`: Next.js frontend UI.
- `apps/api/`: FastAPI backend service.
- `apps/api/app/services/`: provider modules (optimizer, routing, traffic).
- `apps/api/tests/`: backend tests.

## Run Locally
### Backend
```
cd apps/api
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### Frontend
```
cd apps/web
pnpm install
pnpm dev
```

Open `http://localhost:3000`.

## Environment Variables
Copy `.env.example` to `.env` and configure as needed:
- `NEXT_PUBLIC_API_BASE_URL`: frontend API target.
- `OSRM_BASE_URL`: routing provider for map polylines.
- `TRAFFIC_PROVIDER`: `tomtom` or `google`.
- `TRAFFIC_API_KEY`: traffic-enabled routing key.

## Notes
- Traffic travel times are optional; if configured, they populate leg durations.
- The route map auto-fits to the stop coordinates.
