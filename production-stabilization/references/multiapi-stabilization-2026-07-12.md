# MultiAPI Stabilization Reference — 2026-07-12

## Scope

Target was MultiAPI only on S3 (`85.133.250.183:22022`). No changes were made during this audit.

## Live runtime map

- Repository: `/root/multiapi`
- Compose file: `/root/multiapi/docker-compose.yml`
- Production backend container: `multiapi_backend`
- Image: `multiapi-backend`
- Command: `uvicorn app.main:app --host 0.0.0.0 --port 8800`
- Port owner: Docker/Uvicorn on `0.0.0.0:8800`
- Frontend: `multiapi_frontend`
- PostgreSQL: `multiapi_pg`, healthy
- Redis: `multiapi_redis`, running
- Duplicate systemd unit: `multiapi-backend.service`, inactive/disabled; must not be enabled while Docker owns port 8800.

## Observed baseline

- `multiapi_backend`: running, Docker health `healthy`, restart count `0`
- `/health`: HTTP 200, `{"status":"ok","service":"multiai2"}`
- `/ready`: HTTP 200, `{"status":"ready","ninrouter_internal":true}`
- `/openapi.json`: HTTP 200
- Host disk: approximately 84% used, about 7.9 GB free at audit time
- Backend logs showed normal authenticated dashboard traffic and verbose SQLAlchemy SQL logging; no new traceback/critical startup loop appeared in the recent log window.

## Prior failure pattern

The duplicate systemd runtime previously failed with `address already in use` because Docker already owned port 8800. Preserve the healthy Docker runtime; do not start the duplicate unit.

## Existing tests

- `/root/multiapi/tests/test_payment_contracts.py`
- `/root/multiapi/tests/test_release_contracts.py`

Run them in a disposable test environment, not by mutating production containers.

## Remaining release gates

Runtime health is not release readiness. Before declaring stable, verify:

1. Unauthenticated protected endpoints return expected 401/403, never 500.
2. Malformed/invalid auth returns controlled 4xx.
3. Admin routes reject normal users and enforce scopes.
4. Existing contract/regression tests run and results are recorded.
5. Database connectivity and migration ledger are checked read-only or against a disposable clone.
6. Recent logs show no new startup traceback, restart loop, or HTTP 5xx.
7. Exactly one runtime owns port 8800.
8. Backup/rollback evidence exists for any mutation.

## Agent prompt constraints

Use the stabilization prompt from the user-facing report as the starting brief. Keep scope strictly to MultiAPI, add no features, do not enable `multiapi-backend.service`, do not expose secrets, and make only reversible fixes to confirmed P0/P1 blockers.
