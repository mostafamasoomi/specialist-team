# Multi-Server Admin Panel with Push Model

## Architecture

Hub server runs the main dashboard. Remote servers push stats to the hub via a pusher script.

```
Server A (remote)              Server B (hub/dashboard)
┌─────────────────┐           ┌──────────────────────┐
│ admin-panel     │           │ admin-panel           │
│ (local stats)   │           │ (aggregates all)      │
│                 │           │                       │
│ pusher.py  ──────── tunnel ──────►  /api/serverA/push │
│ (every 30s)     │           │ (stores in memory)    │
└─────────────────┘           │                       │
                              │ GET /api/serverA      │
                              │ (returns pushed data) │
                              │                       │
                              │ index.html            │
                              │ (3-column grid)       │
                              └──────────────────────┘
```

## Files per remote server

1. **main.py** — FastAPI app with:
   - `GET /api/stats` — local system stats
   - `GET /api/serverX` — returns pushed data from remote X
   - `POST /api/serverX/push` — receives push from remote X
   - `GET /api/serverX/logs/{service}` — returns pushed logs

2. **pusher.py** — Push script that:
   - Collects system stats (psutil)
   - Checks service status (systemctl is-active)
   - Checks Docker containers (docker inspect)
   - Collects journal/docker logs
   - POSTs JSON to hub via tunnel IP (e.g., `10.10.11.2:8080`)
   - Runs every 30 seconds

3. **static/index.html** — Dashboard with:
   - 3-column grid (one per server)
   - SOC events summary (critical/warning/info)
   - Event chart (24h stacked bar)
   - Service status cards per server
   - Docker container status (for servers with Docker)
   - Log viewer with server/service tabs

4. **systemd services**:
   - `admin-panel.service` — FastAPI on port 8080
   - `admin-pusher.service` — pusher script

## Hub server (receives pushes)

Must have:
- UFW rule: `ufw allow from 10.10.X.0/24 to any port 8080/tcp`
- `/api/serverX/push` endpoint in main.py
- `/api/serverX` GET endpoint to return pushed data
- Frontend JS function `updateSX()` that fetches `/api/serverX` and renders

## Key patterns

- **Push model** (not pull) — remote servers are behind ISP firewalls, so they push outbound
- **Tunnel IP for push** — pusher uses tunnel IP (e.g., `10.10.11.2`), not public IP
- **Online detection** — if `last_push` > 120s ago, mark server as offline
- **Docker stats** — use `docker inspect` (not docker API) for lightweight container status
- **Logs via push** — logs are pushed with stats, not pulled separately (avoids extra connections)
