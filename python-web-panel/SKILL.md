---
name: python-web-panel
description: "Build Python http.server admin panels — SOC dashboards, monitoring UIs, backup systems. Covers architecture, pitfalls, and deployment patterns."
tags: [python, web, dashboard, soc, monitoring, backup, infrastructure]
---

# Python Web Panel — Admin Dashboard Development

## When to Use
Building Python-based web admin panels for server monitoring, SOC dashboards, backup management, or any infrastructure management UI. Two stacks available:
- **http.server** — minimal dependencies, zero pip install, good for simple panels
- **Flask** — better for complex panels with multiple pages, forms, API endpoints, template features. Requires `pip install flask`. **Preferred when panel has 4+ pages, user management, or CRUD forms.**

## User Preferences (ted)
- **Language:** ENGLISH for all panels — user explicitly rejected RTL/Persian panels: "خیلی پیش پا افتاده ست و مسخرهست" (very basic and ridiculous). All UI text, labels, headers, buttons must be English.
- **UI quality:** Must be polished and modern from the start — dark theme, clean typography, card-based layouts, smooth transitions. Never ship a basic/ugly panel. User said "بسیار شیک و جذاب بساز". When user said "از پنلی که برام زدی اصلا راضی نیستم... میخوام بترکونین" it means panels must look like $10K enterprise dashboards, not basic HTML.
- **Feature completeness:** Don't ship stubs or placeholder tabs. Every feature must work end-to-end with real data. User: "کاملش کن".
- **Multi-server logs:** User wants logs from ALL servers, not just local. "روی هر سروری هستش... باید سرویس‌های مهمش خونده شن و لاگشون گرفته شه" — every important service on every server must have its logs collected and displayed.
- **Speed:** Do first, explain if asked. NEVER explain when asked to implement.
- **Format:** Write to files, don't dump in chat. Send file when done.
- **Planning:** Before ANY task, create `/root/.hermes/plans/<task-name>/PLAN.md` + `STATUS.md`. Update STATUS.md after each step. Read PLAN.md at session start.
- **Multi-model review:** For major refactoring, dispatch 3 models (backend, frontend, devops) to debate, then consolidate and implement. User explicitly requested: "پلنش کن ، با کلاد و gpt و glm 5.2 مشورت کن ۲ بار بازنویسیش کنین".
- **Firewall rule:** NEVER open firewall ports without asking user first. User: "دیگه از این به بعد هیچ پورتیو روی فایروال باز نکن".
- **Stack preference for complex panels:** FastAPI backend + Alpine.js frontend for panels with 5+ features. http.server only for simple single-file panels.

## Architecture Pattern

```
admin_panel.py          # Main server + HTML generation
├── backup_engine.py    # Backup logic (service discovery, snapshots)
├── backup_tab.py       # Backup tab UI (HTML + JS)
├── service_discovery.py # Auto-discover services on servers
└── backups.db          # SQLite database
```

### Core Server Structure
```python
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from socketserver import ThreadingMixIn
import threading, json, time, sqlite3, subprocess

class ThreadedHTTPServer(ThreadingMixIn, HTTPServer):
    daemon_threads = True

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        path = self.path.split("?")[0]
        # Route to tab or API
        ...
    
    def do_POST(self):
        # Read body
        content_length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(content_length).decode() if content_length > 0 else None
        ...

if __name__ == "__main__":
    server = ThreadedHTTPServer(("0.0.0.0", 8080), Handler)
    server.serve_forever()
```

## Critical Pitfalls

### 1. F-String Escaping Kills JavaScript (CRITICAL)
Python f-strings interpret `{{` and `}}` as literal `{` and `}`. JavaScript code with objects, functions, and template literals gets corrupted.

**WRONG — f-string with JS:**
```python
return f'''
<script>
function openModal() {{
    var html = '<div onclick="this.closest('.modal').remove()">';
    // ↑ QUOTES BREAK — f-string eats the braces
}}
</script>
'''
```

**RIGHT — string concatenation:**
```python
html = """
<script>
function openModal() {
    var html = '<div onclick="closeModal()">';
    // ↑ Use named function, not inline quotes
}
</script>
"""
return html
```

**Rules:**
- NEVER use f-strings for JavaScript blocks
- Use regular string concatenation for dynamic JS values
- Use named functions instead of inline `onclick="this.closest('.modal').remove()"`
- For dynamic values in JS, inject via `data-*` attributes and read with JS
- Always test JS functions exist: `typeof functionName !== 'undefined'`

### 2. Auto-Reload Kills Modals (UX CRITICAL)
```javascript
// WRONG — kills any open modal/form
setTimeout(() => location.reload(), 30000);

// RIGHT — fetch-based refresh
setInterval(async () => {
    const r = await fetch('/api/v2/data');
    const d = await r.json();
    document.getElementById('content').innerHTML = d.html;
}, 15000);

// OR — pause reload when modal open
function showModal(body) {
    clearTimeout(window._reloadTimer);
    // ... show modal
}
function closeModal() {
    window._reloadTimer = setTimeout(() => location.reload(), 15000);
}
```

### 3. Tab Whitelist Missing (404-like behavior)
When adding new tabs, MUST update the whitelist:
```python
# WRONG — new tab gets overridden to "overview"
if tab not in ("overview","agents","alerts","logs","network","firewall"):
    tab = "overview"

# RIGHT — include new tabs
if tab not in ("overview","agents","alerts","logs","network","firewall","backup"):
    tab = "overview"
```

### 4. SQLite Schema Migration
SQLite has no ALTER TABLE ADD COLUMN IF NOT EXISTS. Always wrap in try/except:
```python
def migrate_db():
    conn = sqlite3.connect(DB_PATH)
    for col_def in ["snapshot_path TEXT DEFAULT ''", "service_label TEXT DEFAULT ''"]:
        col_name = col_def.split()[0]
        try:
            conn.execute(f"ALTER TABLE service_backups ADD COLUMN {col_def}")
        except sqlite3.OperationalError:
            pass  # Column already exists
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA busy_timeout=5000")
    conn.commit(); conn.close()
```

### 5. SSH from Server A to Server B — UFW Blocks
When S3 can't SSH to S2 (UFW blocks), use VPN IP:
```python
# S2's public IP blocked by UFW
# Use backhaul VPN IP instead
DEVICE_SERVICES = {
    2: {"ip": "10.10.11.2"}  # VPN IP, not 91.107.157.214
}
# Also: ufw allow from 10.10.11.0/24 comment 'backhaul-VPN'
```

## Service Discovery Pattern

Auto-discover services on Linux servers:
```python
def discover_services(device_id):
    """Detect systemd, docker, and process-based services"""
    for key in DEVICE_SERVICES[device_id]:
        profile = SERVICE_PROFILES[key]
        if profile["type"] == "systemd":
            cmd = f"systemctl is-active {profile['service']}"
        elif profile["type"] == "docker":
            container = key.split(":")[1]
            cmd = f"docker inspect --format '{{.State.Status}}' {container}"
        elif profile["type"] == "process":
            cmd = f"pgrep -f '{key.split(':')[1]}' && echo active || echo inactive"
        # Execute via SSH or local
```

## Backup System Architecture

### Per-Service Backup with Snapshots
```python
def backup_service(device_id, service_keys):
    for svc_key in service_keys:
        profile = SERVICE_PROFILES[svc_key]
        items_dict = {}
        for item_key, cmd in profile["backup_cmds"].items():
            content = execute(cmd)
            content_hash = hashlib.sha256(content.encode()).hexdigest()[:16]
            prev_hash = get_prev_hash(device_id, svc_key, item_key)
            has_changes = 1 if (prev_hash and prev_hash != content_hash) else 0
            items_dict[item_key] = content
            # Store in DB with hash for diff detection
        
        # Save snapshot to filesystem
        snapshot_path = save_snapshot(device_name, svc_key, items_dict)
```

### Snapshot Directory Structure
```
/root/backups/
└── S3__Local/
    └── docker_wazuh_manager/
        └── 20260703_181432/
            ├── config.txt
            ├── agents.txt
            └── rules.txt
```

## Real-Time Updates

### Server-Sent Events (SSE) — Simpler than WebSocket
```python
# Backend
def do_GET_sse(self):
    self.send_response(200)
    self.send_header("Content-Type", "text/event-stream")
    self.send_header("Cache-Control", "no-cache")
    self.end_headers()
    while True:
        data = json.dumps(get_dashboard_data())
        self.wfile.write(f"data: {data}\n\n".encode())
        self.wfile.flush()
        time.sleep(15)
```

```javascript
// Frontend
const es = new EventSource('/api/v2/events');
es.onmessage = (e) => {
    const data = JSON.parse(e.data);
    updateServerCards(data.servers);
    // Modal stays open! No full reload!
};
```

## Health Monitoring Pattern
Background thread that checks all services every 30s:
```python
import threading, urllib.request, subprocess, time

_health = {}
_health_lock = threading.Lock()

def _health_loop():
    while True:
        try:
            h = {"servers": {}, "last_check": time.time()}
            # Check servers via ping
            for srv in SERVERS:
                try:
                    r = subprocess.run(["ping", "-c", "1", "-W", "2", srv["ip"]],
                                      capture_output=True, timeout=3)
                    h["servers"][srv["ip"]] = {"online": r.returncode == 0}
                except: h["servers"][srv["ip"]] = {"online": False}
            # Check APIs (must authenticate for Wazuh!)
            try:
                req = urllib.request.Request(f"{WAZUH_API}/security/user/authenticate", method="POST")
                cred = base64.b64encode(f"{WAZUH_USER}:{WAZUH_PASS}".encode()).decode()
                req.add_header("Authorization", f"Basic {cred}")
                with urllib.request.urlopen(req, timeout=3, context=ssl_ctx):
                    h["wazuh"] = {"status": "healthy"}
            except: h["wazuh"] = {"status": "unhealthy"}
            with _health_lock:
                _health.update(h)
        except: pass
        time.sleep(30)

threading.Thread(target=_health_loop, daemon=True).start()
```

**PITFALL:** Wazuh API returns 401 without auth token. Always authenticate before health check.

## Rate Limiting Pattern
```python
from collections import defaultdict

class RateLimiter:
    def __init__(self, max_req=60, window=60):
        self.max_req = max_req
        self.window = window
        self.requests = defaultdict(list)
    
    def is_allowed(self, ip):
        now = time.time()
        self.requests[ip] = [t for t in self.requests[ip] if now - t < self.window]
        if len(self.requests[ip]) >= self.max_req:
            return False
        self.requests[ip].append(now)
        return True

rate_limiter = RateLimiter()
# In Handler.do_GET: if not rate_limiter.is_allowed(self.client_address[0]): send 429
```

## Response Caching Pattern
```python
class TTLCache:
    def __init__(self):
        self._store = {}
        self._lock = threading.Lock()
    
    def get(self, key):
        with self._lock:
            if key in self._store:
                expiry, value = self._store[key]
                if time.time() < expiry: return value
                del self._store[key]
        return None
    
    def set(self, key, value, ttl=15):
        with self._lock:
            self._store[key] = (time.time() + ttl, value)

cache = TTLCache()
# Usage: data = cache.get("agents") or cache.set("agents", fetch_agents(), 30)
```

## SSE (Server-Sent Events) Pattern
Simpler than WebSocket for one-way push updates:
```python
def do_GET_events(self):
    self.send_response(200)
    self.send_header("Content-Type", "text/event-stream")
    self.send_header("Cache-Control", "no-cache")
    self.send_header("Connection", "keep-alive")
    self.end_headers()
    while True:
        data = json.dumps(get_dashboard_data())
        self.wfile.write(f"data: {data}\n\n".encode())
        self.wfile.flush()
        time.sleep(15)
```
```javascript
const es = new EventSource('/api/v2/events');
es.onmessage = (e) => {
    const data = JSON.parse(e.data);
    updateDashboard(data);  // DOM update, not full reload!
};
```

## Authentication Pattern
```python
import hashlib, secrets, base64, os

ADMIN_USER = os.environ.get("ADMIN_USER", "admin")
ADMIN_PASS = os.environ.get("ADMIN_PASS", "Ted@2025")

def check_auth(headers):
    auth = headers.get("Authorization", "")
    if auth.startswith("Basic "):
        decoded = base64.b64decode(auth[6:]).decode()
        user, passwd = decoded.split(":", 1)
        return user == ADMIN_USER and passwd == ADMIN_PASS
    return False

# In Handler:
def do_GET(self):
    if not check_auth(self.headers):
        self.send_response(401)
        self.send_header("WWW-Authenticate", 'Basic realm="SOC Admin"')
        self.end_headers()
        return
    # ... handle request
```

## Deployment
```bash
# Syntax check
python3 -c 'import py_compile; py_compile.compile("/root/admin_panel.py", doraise=True)'

# Restart
systemctl restart admin-panel.service

# Test
curl -s http://localhost:8080/?tab=backup | grep -o 'Backup' | head -3
curl -s http://localhost:8080/api/v2/health
```

## FastAPI + Vanilla JS SPA Pattern (v4.0 — Recommended)

For panels that need clean separation of concerns without framework overhead. Tested on S3 admin panel (2026-07-09).

### Backend Structure (FastAPI)
```python
from fastapi import FastAPI, Request, Depends
from fastapi.responses import HTMLResponse, StreamingResponse
from pathlib import Path

app = FastAPI()

@app.get("/", response_class=HTMLResponse)
async def spa():
    html = (Path(__file__).parent / "static" / "index.html").read_text()
    return HTMLResponse(html)

@app.get("/api/v2/data")
def get_data():
    return {"items": [...]}

# Background refresh thread
import threading
def refresh_loop():
    while True:
        # collect data, update cache
        time.sleep(15)
threading.Thread(target=refresh_loop, daemon=True).start()
```

### Frontend Structure (Single HTML file)
```html
<!DOCTYPE html>
<html>
<head><script src="https://cdn.tailwindcss.com"></script></head>
<body>
  <nav id="tabs"></nav>
  <main id="content"></main>
  <script>
    const TABS = [['overview','Overview'],['data','Data']];
    let currentTab = 'overview';

    function renderTabs() {
      document.getElementById('tabs').innerHTML = TABS.map(([id,label]) =>
        `<a onclick="switchTab('${id}')" class="${id===currentTab?'active':''}">${label}</a>`
      ).join('');
    }

    async function loadTab(tab) {
      const r = await fetch(`/api/v2/${tab}`);
      const data = await r.json();
      document.getElementById('content').innerHTML = renderers[tab](data);
    }

    const renderers = {
      overview: d => `<div>${d.items.map(i => `<div>${i.name}</div>`).join('')}</div>`,
      data: d => `<table>...</table>`,
    };

    renderTabs();
    loadTab(currentTab);
  </script>
</body>
</html>
```

### Key advantages over Alpine.js:
- No framework dependency (just Tailwind CDN)
- Full control over rendering logic
- Easier to debug (plain JS, no reactivity magic)
- Smaller payload (no Alpine.js library)

### Key advantages over inline HTML in Python:
- Frontend and backend are separate files
- No f-string/JS escaping issues
- Can iterate on UI without touching Python
- SSE updates via EventSource (no page reload)

**Pitfall:** FastAPI doesn't serve static files by default. Add explicit route for `/` or use `StaticFiles` mount.

**Pitfall:** systemd service must use correct Python path. S3: `/usr/bin/python3.11`, not `/usr/local/bin/python3`.

## FastAPI + Alpine.js Pattern (Complex Panels)

For panels with 5+ features, use FastAPI backend + Alpine.js frontend instead of http.server. This provides:
- Proper API design with OpenAPI docs
- Async support for non-blocking I/O
- Alpine.js reactivity without full page reloads
- Clean separation of frontend/backend

### Backend Structure (FastAPI)
```python
from fastapi import FastAPI, HTTPException
from fastapi.responses import HTMLResponse
import subprocess, psutil, docker

app = FastAPI(title="SOC Admin Panel")

@app.get("/", include_in_schema=False)
async def serve_frontend():
    from pathlib import Path
    html_path = Path("/root/admin-panel/static/index.html")
    return HTMLResponse(content=html_path.read_text())

@app.get("/api/stats")
async def get_stats():
    # Collect system stats, services, docker, firewall
    return {"servers": [...], "services": [...], "docker": [...]}
```

### Frontend Structure (Alpine.js + Tailwind)
```html
<script defer src="https://cdn.jsdelivr.net/npm/alpinejs@3.x.x/dist/cdn.min.js"></script>
<body x-data="dashboard()" x-init="init()">
    <div x-show="activeTab === 'overview'" x-transition>
        <template x-for="server in servers" :key="server.id">
            <div class="bg-slate-900 rounded-2xl p-5">
                <span x-text="server.name"></span>
                <span :class="server.online ? 'text-emerald-400' : 'text-red-400'" 
                      x-text="server.online ? 'Online' : 'Offline'"></span>
            </div>
        </template>
    </div>
</body>
```

### Key Differences from http.server
| Feature | http.server | FastAPI + Alpine.js |
|---------|-------------|---------------------|
| Routing | Manual path parsing | Decorator-based |
| Frontend | Inline HTML in Python | Separate HTML file |
| Reactivity | Full page reload | Alpine.js DOM updates |
| API docs | Manual | Auto-generated OpenAPI |
| CORS | Manual headers | Middleware |

**Pitfall:** When adding routes to FastAPI, ensure the `app` variable is exported at module level for uvicorn. If using `__name__ == "__main__"`, uvicorn needs the module name, not the file path.

**Pitfall:** systemd service for FastAPI uses uvicorn: `ExecStart=/usr/local/bin/uvicorn admin_panel:app --host 0.0.0.0 --port 8080`

## Traffic Monitoring Collection

When adding a Traffic tab, collect these metrics in a background thread:

| Metric | Command | Notes |
|--------|---------|-------|
| Connection states | `ss -tunp` | Parse state column, count per state |
| Top source IPs | `ss -tunp` | Extract IP from column 5, top 10 |
| Blocked count | `journalctl -k --since '1 hour ago' \| grep -c 'UFW BLOCK'` | Count UFW blocks |
| Bandwidth | `/proc/net/dev` | Parse rx/tx bytes per interface |
| Wazuh alerts | Indexer API `wazuh-alerts-4.x-*/_search` | Filter by `rule.groups:network` |

**Pitfall:** `ss -tunp` output varies by Linux version. Always handle empty/malformed lines gracefully.

## Deploy Script Pattern

When SSH to a target server is down, prepare files locally and create a deploy script:

```bash
#!/bin/bash
# /tmp/deploy_s3.sh — run when SSH is restored
set -e
HOST="85.133.250.183"; PASS="xxx"; PORT=22022

# Copy files
sshpass -p "$PASS" scp -P $PORT /tmp/new_module.py root@$HOST:/root/admin-panel/

# Restart
sshpass -p "$PASS" ssh -p $PORT root@$HOST "systemctl restart admin-panel.service"

# Verify
sleep 3
sshpass -p "$PASS" ssh -p $PORT root@$HOST "curl -s http://localhost:8080/api/v2/health"
```

**Prevention:** Add sshd watchdog cron on all servers:
```bash
*/5 * * * * systemctl is-active sshd || systemctl restart sshd
```

## Flask Panel Pattern (for complex panels)

When panel has 4+ pages, user management, or CRUD forms, use Flask instead of http.server.

### Critical: Jinja2 Template Inheritance Does NOT Work with `render_template_string` Concatenation

**WRONG — concatenating layout + page breaks blocks:**
```python
LAYOUT = """<!DOCTYPE html>...{% block content %}{% endblock %}..."""
DASHBOARD = """{% extends layout %}{% block content %}...{% endblock %}"""
return render_template_string(LAYOUT + DASHBOARD)  # ❌ "block 'content' defined twice"
```

**RIGHT — standalone page templates (no inheritance):**
```python
LAYOUT = """<!DOCTYPE html>...{% block content %}{% endblock %}..."""
DASHBOARD = """...just the inner content, no extends/blocks..."""
page = LAYOUT.replace('{% block content %}', DASHBOARD)
return render_template_string(page)
```

**OR — completely standalone templates per page (recommended for complex panels):**
```python
@app.route("/")
def dashboard():
    page = f"""<!DOCTYPE html><html>...{stats_html}...</html>"""
    return wrap(page, "dashboard")  # wrap() adds nav + CSS

def wrap(page, active, title="Smart DNS"):
    nav = build_nav(active)
    return f"""<!DOCTYPE html><html><head>{CSS}</head><body>{nav}<div class="w">{page}</div></body></html>"""
```

### Cross-Server Data Push Pattern

When data is collected on one server (S2) but displayed on another (S3):

**S2 (collector) → POST to S3 (panel):**
```python
# collect.sh on S2
curl -s -X POST "http://S3_IP:3002/api/push" \
  -H 'Content-Type: application/json' \
  -d "$PAYLOAD"
```

**S3 (panel) receives:**
```python
@app.route('/api/push', methods=['POST'])
def api_push():
    data = request.json
    db = get_db()
    for entry in data:
        db.execute("INSERT INTO usage ... ON CONFLICT DO UPDATE ...", ...)
    db.commit()
    return jsonify({"ok": True, "inserted": len(data)})
```

**Pitfall:** SSH from S2 to S3 may timeout on long commands. Use HTTP push instead of rsync/SSH for data sync. HTTP is faster and more reliable across datacenters.

### Flask systemd Service

```ini
[Unit]
Description=DNS Accounting Panel
After=network.target

[Service]
Type=simple
ExecStart=/usr/bin/python3 /opt/panel/panel.py
Restart=always
RestartSec=3
WorkingDirectory=/opt/panel

[Install]
WantedBy=multi-user.target
```

**Pitfall:** `systemctl restart` may not pick up code changes if `__pycache__` exists. Always `rm -rf __pycache__` before restart.

### SQLite Schema Migration (Flask)

```python
def init_db():
    db = get_db()
    db.executescript("""CREATE TABLE IF NOT EXISTS ...""")
    # Add missing columns gracefully
    for col, typ, default in [("new_col", "TEXT", "'default'")]:
        try:
            db.execute(f"ALTER TABLE table_name ADD COLUMN {col} {typ} DEFAULT {default}")
        except sqlite3.OperationalError:
            pass  # Column already exists
    db.commit(); db.close()
```
