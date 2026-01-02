# Repository Guidelines

## Project Structure & Module Organization
- `apps/web/`: Next.js UI using shadcn/ui components (forms, tables, dialogs).
- `apps/api/`: Python FastAPI backend (geocoding, matrix lookup, optimization).
- `apps/api/app/services/`: provider interfaces (e.g., `geocoding.py`, `matrix.py`) to swap ORS ↔ OSRM.
- `apps/api/tests/`: backend unit tests (optimizer + constraints).
- `.env.example`: sample config (API keys, base URLs). Never commit real secrets.

## Build, Test, and Development Commands
Frontend (from `apps/web`):
- `pnpm install`: install dependencies.
- `pnpm dev`: run the UI locally.
- `pnpm lint`: run ESLint checks.

Backend (from `apps/api`):
- `python -m venv .venv && source .venv/bin/activate`
- `pip install -r requirements.txt`
- `uvicorn app.main:app --reload`: run API locally.
- `pytest`: run backend tests.

## Coding Style & Naming Conventions
- Python: 4-space indent; keep modules small; prefer pure functions in `services/`.
- TypeScript/React: components in `PascalCase`, hooks `useX`, files `kebab-case.tsx`.
- Formatting/linting: run `pnpm lint` for web; keep backend formatted via the repo’s configured formatter/linter (don’t reformat unrelated code).

## Testing Guidelines
- Backend uses `pytest`. Add tests for:
  - time windows (morning/afternoon/fixed),
  - service durations,
  - infeasible inputs (return clear errors).
- Test files: `test_*.py`. Prefer deterministic fixtures (no live API calls).

## Commit & Pull Request Guidelines
- If no convention exists yet, use Conventional Commits: `feat:`, `fix:`, `chore:`, `docs:`.
- PRs must include:
  - a short description of the user-facing change,
  - screenshots for UI changes,
  - notes on any new env vars / config.
- Do not include real patient data in issues, PRs, logs, or test fixtures—use synthetic addresses.
