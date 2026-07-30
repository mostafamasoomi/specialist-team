# Panel Stabilization Reference — 2026-07-12

## Scope and runtime mapping

- MultiAI active compose: `/root/multiai/docker-compose.multiai.yml`
- MultiAI API: container `multiai-multiai_api-1`, host `127.0.0.1:8001 -> 8000`
- MultiAI dependencies: Postgres, Redis, LiteLLM, tunnel
- MultiAPI active runtime: Docker container `multiapi_backend`, owns `0.0.0.0:8800`
- Duplicate `multiapi-backend.service` used the same port and was disabled after explicit approval.
- SOC work was out of scope for the final panel task; do not infer its runtime for MultiAI/MultiAPI.

## Verified repair patterns

### MultiAI startup loop

Symptoms:

- API container exited/restarted with code 0.
- Dockerfile used `CMD ["python", "app.py"]` while `app.py` only defined a FastAPI object.
- Compose also required `SOCKS5_PROXY_URL`, missing from `.env`.
- Startup migration sent a whole multi-statement SQL file through asyncpg, causing `cannot insert multiple commands into a prepared statement`.

Minimal repairs:

- Run FastAPI with `uvicorn app:app --host 0.0.0.0 --port 8000`.
- Add the project-documented internal tunnel value only after backup: `SOCKS5_PROXY_URL=socks5://multiai_tunnel:9090`.
- Execute migration statements individually with a quote/comment-aware splitter.
- Remove unsupported PostgreSQL syntax such as `ADD CONSTRAINT IF NOT EXISTS` when the migration ledger guarantees one-time application.
- Take `pg_dump` before migration and verify the migration ledger after startup.

Verification achieved:

- `/health`: 200 with `db=ok`, `redis=ok`
- `/v1/models`: 200
- `/openapi.json`: 200
- migration ledger contained 0001 through 0004
- container stayed running without restart loop

### MultiAPI startup/import loop

Symptoms:

- systemd crashed with missing `get_admin_user`.
- after that import fix, SQLAlchemy failed because `Pricing` was declared twice with the same table name in shared metadata.
- a Docker runtime was already the real port owner, so systemd also had an `address already in use` loop.

Minimal repairs:

- Add a narrow JWT admin-claim dependency: normal token -> 403, invalid subject -> 401.
- Keep one canonical Pricing ORM model; adapt admin router fields to it. Do not use `extend_existing=True` to hide mismatched schemas.
- Identify the cgroup/port owner. Preserve the healthy Docker runtime and disable only the duplicate systemd unit after explicit approval.

Verification achieved:

- Docker container `multiapi_backend`: running, healthy, restart count 0
- `/health`: 200
- `/ready`: 200
- `/openapi.json`: 200
- Python compile/import: pass

## Test lessons

- Run pytest in a disposable test container/image, not by mutating production containers.
- Current MultiAI core/security suite reached `125 passed`; real disposable-DB migration suite reached `4 passed`.
- Test harness required an explicit Starlette `_TestClientTransport(client=("testclient", 50000))` argument for the installed httpx version.
- Migration tests using asyncpg must use `NullPool` when each test calls `asyncio.run`; otherwise connections become attached to a closed/different event loop.
- Mount the repository root when tests reference compose files; mounting only `backend/` makes path-based tests falsely fail.
- Test warnings are not passes; record warnings separately and do not claim full release readiness without authenticated E2E, dependency-failure tests, backup/restore and rollback evidence.

## Scoring lesson

Three independent judges should score health, stability and practicality separately. Treat health 200 as availability evidence only. Stable release requires no P0/P1, reproducible tests, authenticated flows, dependency recovery, rollback/restore evidence and observation windows.
