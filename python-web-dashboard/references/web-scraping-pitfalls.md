# Web Scraping Pitfalls for Python Dashboards

## Security Risks

### 1. Pipe to interpreter (curl | python3)
**Problem:**
Piping raw HTML output from `curl` directly to Python interpreters (`curl | python3 -c`) creates security vulnerabilities:
- Arbitrary code execution via shell injection
- Blocked by approval checks in cron jobs
- Risk of XSS if HTML contains malicious scripts

**Example of unsafe pattern:**
```bash
curl -sL <url> | python3 -c "import sys; print(sys.stdin.read())"
```

**Safe alternatives:**
- Use `urllib.request` for controlled HTTP requests
- Use `tirith run <url>` for safe inspection
- Use `vet <url>` for content validation

## Parsing Pitfalls

### 2. HTML parsing errors
**Problem:**
- Malformed HTML breaks parsing
- Missing closing tags cause DOM errors
- JavaScript strings containing `</script>` break script blocks

**Fix:**
```python
import re

# Clean HTML before parsing
html = re.sub(r'<script[^>]*>.*?</script>', '', html, flags=re.DOTALL)
html = re.sub(r'<style[^>]*>.*?</style>', '', html, flags=re.DOTALL)
html = re.sub(r'<[^>]+>', ' ', html)  # Remove all tags for text extraction
```

## Rate Limiting

### 3. API rate limits
**Problem:**
- Many APIs (e.g., news, AI models) have rate limits
- Exceeding limits can result in IP bans

**Fix:**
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

## Debugging Tips

### 4. Debugging HTTP requests
**Use `requests` library for better debugging:**
```python
import requests

try:
    response = requests.get(url, headers={"User-Agent": "Mozilla/5.0"}, timeout=10)
    response.raise_for_status()
    print(f"Status: {response.status_code}")
    print(f"Headers: {response.headers}")
    print(f"Content: {response.text[:500]}")
except requests.exceptions.RequestException as e:
    print(f"Request failed: {e}")
```

## Example: Safe Scraper

```python
import urllib.request
import json

def fetch_safe(url):
    try:
        req = urllib.request.Request(
            url,
            headers={"User-Agent": "Mozilla/5.0"}
        )
        with urllib.request.urlopen(req, timeout=15) as response:
            data = response.read().decode("utf-8", errors="replace")
            return json.loads(data) if data.strip().startswith('{') else data
    except Exception as e:
        print(f"Fetch error: {e}")
        return None
```