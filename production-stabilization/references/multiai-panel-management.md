# Multiai Panel Management — S3

## Stack (as of 2026-07-18 evening)

| Service | Port | Image | Status |
|---|---|---|---|
| multiai_api | 8081→8000 | FastAPI | healthy |
| multiai_frontend | 3003→3000 | Next.js 15 | healthy |
| multiai_litellm | 4000 (internal) | LiteLLM | healthy |
| multiai_pg | 5432 (internal) | PostgreSQL | healthy |
| multiai_redis | 6379 (internal) | Redis 7 | healthy |

**Tunnel container REMOVED** — backhaul HTTP proxy used directly.

## Key Paths

- Project: `/root/multiai/`
- Compose: `/root/multiai/docker-compose.multiai.yml`
- Backend: `/root/multiai/backend/`
- Frontend: `/root/multiai/frontend/`
- LiteLLM config: `/root/multiai/backend/litellm_config.yaml`
- Git: `master` branch, `https://github.com/mostafamasoomi/multiai.git`

## Proxy Routing

All providers route through backhaul tunnel:
```
HTTP_PROXY: http://10.10.11.2:8888
HTTPS_PROXY: http://10.10.11.2:8888
NO_PROXY: localhost,127.0.0.1,multiai_pg,multiai_redis,multiai_litellm,multiai_frontend
```

Applied to: `multiai_api`, `multiai_litellm`, `multiai_bot`.

## Exchange Rate — REMOVED

User requested full removal of exchange rate from API. All `exchangeRate`/`markupPct` fields stripped from:
- `_catalog_row_to_item()` in content.py
- `/catalog/models` response
- `/v1/models` response
- `/pricing-table` response

Hardcoded `_get_exchange_rate()` returns `80000.0, 0` with no API call.

## Working Models (DB — 28 total)

**Providers:** bynara (21), google (7)

### bynara models (via router.bynara.id)
tencent-hy3, mistral-large, mistral-medium-3-5, deepseek-v4-pro, deepseek-v4-flash, deepseek-v4-pro-bynara, deepseek-v4-flash-bynara, mimo-v2.5-pro, mimo-v2.5-pro-ultraspeed, kr/claude-sonnet-4.5, kr/claude-haiku-4.5, kr/deepseek-3.2, kr/qwen3-coder-next, kr/glm-5, kr/MiniMax-M2.5, kr/claude-sonnet-4.5-thinking, kr/claude-haiku-4.5-thinking, kr/claude-sonnet-4.5-agentic, kr/claude-haiku-4.5-agentic, kr/claude-sonnet-4.5-thinking-agentic, kr/claude-haiku-4.5-thinking-agentic

### google models (via 9router → gc/ prefix)
gc/gemini-2.5-pro, gc/gemini-2.5-flash, gc/gemini-2.5-flash-lite, gc/gemini-3-pro-preview, gc/gemini-3-flash-preview, gc/gemini-3.1-pro-preview, gc/gemini-3.1-flash-lite-preview

### Other
qd/qmodel_latest (bynara)

### LiteLLM routing
- bynara models → `router.bynara.id/v1` with `BYNARA_API_KEY` or `BYNARA_API_KEY_2`
- kr/*, gc/*, qd/* models → `172.17.0.1:20128/v1` (9router on host)

## Demo User

- Email: `demo@multiai.com`
- User ID: 1
- **Only user** — demo@test.ir (id=28) was deleted

**Pitfall:** Deleting users requires cascade through 20 FK tables. Use this SQL pattern:
```sql
DELETE FROM usage_events WHERE user_id=X;
DELETE FROM api_keys WHERE user_id=X;
DELETE FROM assistants WHERE user_id=X;
DELETE FROM conversations WHERE user_id=X;
DELETE FROM ledger WHERE user_id=X;
DELETE FROM notifications WHERE user_id=X;
DELETE FROM payment_orders WHERE user_id=X;
DELETE FROM payments WHERE user_id=X;
DELETE FROM quota WHERE user_id=X;
DELETE FROM rag_chunks WHERE user_id=X;
DELETE FROM rag_documents WHERE user_id=X;
DELETE FROM rag_embedding_usage WHERE user_id=X;
DELETE FROM scheduled_tasks WHERE user_id=X;
DELETE FROM sessions WHERE user_id=X;
DELETE FROM skill_template_ratings WHERE user_id=X;
DELETE FROM skill_templates WHERE user_id=X;
DELETE FROM subscriptions WHERE user_id=X;
DELETE FROM task_executions WHERE user_id=X;
DELETE FROM wallet WHERE user_id=X;
DELETE FROM wallet_reservations WHERE user_id=X;
DELETE FROM users WHERE id=X;
```

## Captcha System

- Endpoint: `GET /api/captcha` → returns `{token, captcha}` (base64 PNG)
- Storage: Redis key `captcha:{token}` with 5min TTL (`rds.setex`)
- **REQUIRED** for both signup and login — not optional
- Backend verifies: `if not payload.captcha_token or not payload.captcha_answer: return 400`
- Frontend: image captcha with math problem, refresh button

**Pitfall:** `rds.setex()` must be `await`ed. Without await, session/captcha silently fails.

## Web Search (DuckDuckGo)

- Function: `_web_search()` in chat.py
- **Critical:** User-Agent MUST be Chrome-like: `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36`
- Old UA `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36` returns empty results
- Regex: `result__a` class for links, `result__snippet` for snippets

## Model Test Endpoint

- `GET /api/admin/test-models` → pings every model via LiteLLM
- **Requires auth** — frontend sends `Authorization: Bearer` header
- Returns `{results: [{id, name, ok, status, error}], total, ok}`

## Restart Pattern

```bash
ssh -p 22022 root@85.133.250.183 'cd /root/multiai && docker compose -f docker-compose.multiai.yml restart'
```

**Never use `docker compose down`** unless you have cached images (Docker Hub unreachable from Iran).

## Git Push

```bash
cd /root/multiai
git add -A && git commit -m "message"
git -c http.proxy=http://10.10.11.2:8888 push origin master
```

Must use proxy for GitHub access from S3.

## Health Check

```bash
curl -s http://localhost:8081/health  # API
curl -sI http://localhost:3003         # Frontend
curl -s http://localhost:4000/health/liveliness  # LiteLLM
```

## Docker Build on S3 (Iran)

```bash
# Must use legacy builder (BuildKit can't use proxy)
DOCKER_BUILDKIT=0 docker compose -f docker-compose.multiai.yml build <service>

# Or pass proxy as build args for BuildKit
docker compose build --build-arg HTTP_PROXY=http://10.10.11.2:8888 --build-arg HTTPS_PROXY=http://10.10.11.2:8888
```

**Pitfall:** `docker compose build` without proxy fails on npm/pip install. Docker daemon proxy config (`/etc/systemd/system/docker.service.d/http-proxy.conf`) doesn't propagate to BuildKit. Use `DOCKER_BUILDKIT=0` or pass `--build-arg`.

## Known Issues

1. Frontend build requires Docker Hub (unreachable from Iran without cached images)
2. All 28 models return 0/28 OK on test — API keys likely expired or litellm config mismatch
3. `/settings` page returns 404
4. OpenAPI/Swagger disabled in production (intentional)
