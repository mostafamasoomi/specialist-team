---
name: python-web-dashboard
description: "Build and maintain Python-based web dashboards (http.server). Covers critical pitfalls with f-string/JavaScript escaping, threading, SQLite concurrency, auth patterns, and real-time updates via SSE."
tags: [python, web, dashboard, http-server, sqlite, sse, admin-panel]
---

# Python Web Dashboard Patterns

## When to use
Building admin panels, monitoring dashboards, or any web UI served by Python's http.server module. Especially relevant for SOC dashboards, infrastructure monitoring, and internal tools.

## Critical Pitfalls

### P1: Python f-string BREAKS JavaScript (CRITICAL)
**This is the #1 cause of broken dashboards.** When generating HTML with JavaScript inside a Python f-string, the `{` and `}` characters in JS get interpreted as Python f-string placeholders.

### P7: Web scraping and data fetching pitfalls
When building dashboards that fetch external data (news, AI model updates, API status), avoid piping raw `curl` output directly to interpreters like `python3 -c`. This creates security risks and can be blocked by approval checks.

**Fix: Use safe, vetted methods:**
- Prefer `urllib.request` in Python scripts for controlled HTTP requests
- For CLI tools, use `tirith run <url>` or `vet <url>` for safe inspection
- When parsing HTML, use `re.sub` to clean scripts/styles before processing

**Example safe scraper:**
```python
import urllib.request, re
req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
html = urllib.request.urlopen(req, timeout=15).read().decode("utf-8", errors="replace")
# Clean before parsing
html = re.sub(r'<script[^>]*>.*?</script>', '', html, flags=re.DOTALL)
html = re.sub(r'<style[^>]*>.*?</style>', '', html, flags=re.DOTALL)
```

**Symptoms:**
- JavaScript functions are `undefined` in browser console
- `Unexpected token ')'` errors
- Modal popups don't open
- Buttons do nothing

**Root cause:**
```python
# BROKEN — Python eats the JS braces
html = f'''
<script>
function loadData() {{
    fetch("/api/data").then(r => r.json()).then(d => {{
        document.getElementById("result").innerHTML = d.value;
    }});
}}
</script>
'''
```

**Fix: Use regular strings, not f-strings, for JavaScript blocks:**
```python
# CORRECT — no f-string prefix
html = '''
<script>
function loadData() {
    fetch("/api/data").then(r => r.json()).then(d => {
        document.getElementById("result").innerHTML = d.value;
    });
}
</script>
'''
```

**If you need dynamic values in JS, pass them as data attributes:**
```python
html = '<div data-device-id="' + str(device_id) + '"></div>'
html += '''
<script>
var deviceId = document.querySelector("[data-device-id]").dataset.deviceId;
</script>
'''
```

### P2: `</script>` inside string literals breaks HTML parsing
If JavaScript code contains `</script>` inside a string (e.g., in an onclick handler), the HTML parser closes the `<script>` tag prematurely.

**Fix:** Never put `</script>` in JS strings. Use `\x3c/script>` or avoid it entirely.

### P3: Single-threaded HTTPServer blocks on I/O
`http.server.HTTPServer` is single-threaded. One SSH call with 8s timeout blocks all other requests for 8 seconds.

**Fix:**
```python
from http.server import HTTPServer, BaseHTTPRequestHandler
from socketserver import ThreadingMixIn

class ThreadedHTTPServer(ThreadingMixIn, HTTPServer):
    daemon_threads = True
```

### P4: `setTimeout(()=>location.reload(), 30000)` destroys UX
Full page reload every 30 seconds kills:
- Open modals/popups
- Scroll position
- Form state
- Tab selection (sometimes)

**Fix: Use SSE (Server-Sent Events) or fetch-based refresh:**
```python
# Backend: SSE endpoint
def handle_sse(self):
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
// Frontend: SSE client
const es = new EventSource("/api/events");
es.onmessage = (e) => {
    const data = JSON.parse(e.data);
    updateDashboard(data);  // Only update changed elements
};
```

### P5: SQLite "database locked" / "no such column"
SQLite has write locks. Concurrent requests from ThreadingHTTPServer can cause `database is locked` errors. Schema changes (ALTER TABLE) fail silently if column already exists.

**Fix: WAL mode + busy_timeout:**
```python
def get_db():
    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA busy_timeout=5000")
    return conn
```

**Schema migration pattern:**
```python
def migrate_db():
    conn = get_db()
    for col_def in ["new_col TEXT DEFAULT ''", "another_col INTEGER DEFAULT 0"]:
        col_name = col_def.split()[0]
        try:
            conn.execute(f"ALTER TABLE my_table ADD COLUMN {col_def}")
        except sqlite3.OperationalError:
            pass  # Column already exists
    conn.commit()
    conn.close()
```

### P6: No authentication = security disaster
A dashboard without auth exposes server data, Wazuh alerts, firewall rules, and potentially SSH credentials to anyone who can reach the port.

**Fix: Basic Auth with env vars:**
```python
import base64, os, functools

ADMIN_USER = os.environ.get("ADMIN_USER", "admin")
ADMIN_PASS = os.environ.get("ADMIN_PASS", "")

def require_auth(handler):
    @functools.wraps(handler)
    def wrapper(self, *args, **kwargs):
        auth = self.headers.get("Authorization", "")
        if auth.startswith("Basic "):
            decoded = base64.b64decode(auth[6:]).decode()
            user, passwd = decoded.split(":", 1)
            if user == ADMIN_USER and passwd == ADMIN_PASS:
                return handler(self, *args, **kwargs)
        self.send_response(401)
        self.send_header("WWW-Authenticate", 'Basic realm="Admin"')
        self.end_headers()
        self.wfile.write(b'{"error":"Unauthorized"}')
    return wrapper
```

## Architecture Template

```
project/
├── admin_panel.py          # Main server (HTTPServer + Handler)
├── .env                    # Credentials (ADMIN_USER, ADMIN_PASS, SSH_PASS)
├── modules/
│   ├── backup_engine.py    # Backup logic
│   ├── service_discovery.py # Service detection
│   ├── backup_tab.py       # Backup tab HTML/API
│   └── api_fetcher.py      # External API data fetching
├── references/
│   └── web-scraping-pitfalls.md  # Safe scraping patterns
└── data/
    └── admin.db            # SQLite database
```

## Rate Limiting Pattern
```python
from collections import defaultdict
import time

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
```

## Health Monitoring Pattern
```python
import threading

_health = {"servers": {}, "services": {}, "last_check": 0}
_health_lock = threading.Lock()

def health_check_loop():
    while True:
        data = {"servers": {}, "last_check": time.time()}
        for srv in SERVERS:
            data["servers"][srv["ip"]] = {
                "online": ping_server(srv["ip"]),
                "checked_at": time.time()
            }
        with _health_lock:
            _health.update(data)
        time.sleep(30)

threading.Thread(target=health_check_loop, daemon=True).start()
```

## Responsive Tables (CSS)
```css
@media (max-width: 768px) {
    .responsive-table thead { display: none; }
    .responsive-table tr {
        display: block;
        margin-bottom: 1rem;
        border: 1px solid #374151;
        border-radius: 0.75rem;
        padding: 0.75rem;
    }
    .responsive-table td {
        display: flex;
        justify-content: space-between;
        padding: 0.25rem 0;
    }
    .responsive-table td::before {
        content: attr(data-label);
        font-weight: 600;
        color: #9ca3af;
    }
}
```
