# Docker Build in Iran — Proxy & YAML Pitfalls

## Docker Hub unreachable

From S3 (Iran), Docker Hub is unreachable without proxy. `docker pull` and `docker build` both fail with `i/o timeout` or `DeadlineExceeded`.

**Fix: Use cached images only.** When `docker compose up -d` triggers a rebuild, use `--no-build` instead:
```bash
docker compose -f docker-compose.multiai.yml up -d --no-build
```

**Hotfix running containers without rebuild:**
```bash
# Copy source file into container
docker cp /path/to/fixed.py container_name:/app/fixed.py
# Restart only that service
docker compose restart service_name
```

**Building with proxy (when needed):**
```bash
HTTP_PROXY=http://10.10.11.2:8888 HTTPS_PROXY=http://10.10.11.2:8888 \
  docker compose build --build-arg HTTP_PROXY=http://10.10.11.2:8888 \
  --build-arg HTTPS_PROXY=http://10.10.11.2:8888
```

## Python YAML dump breaks Docker Compose

`yaml.dump()` can corrupt `depends_on` format:
- Dict `depends_on: {service: {condition: service_healthy}}` → becomes unintelligible
- List `depends_on: [service1, service2]` → becomes nested dicts

**Always verify with `docker compose config` after YAML dump.** If it fails with "must be a array", rebuild from original git commit:
```bash
git show HEAD~1:docker-compose.multiai.yml > /tmp/orig.yml
# Apply minimal changes to orig.yml, NOT round-trip dump
```

## AdGuard Home configuration pitfalls

- `upstream_dns_file` uses dnsmasq format `[/domain/]server` — **not valid for AdGuard**. If set, AdGuard falls back to hardcoded quad9 defaults.
- `upstream_mode: parallel_best` is invalid — use `fastest_addr` or `load_balance`.
- `fastest_timeout: 2` is invalid — must be `2s` (duration string).
- After `sed -i` on AdGuardHome.yaml, always check `journalctl -u AdGuardHome` for parse errors before restarting.

## S3 DNS setup for gaming

**Architecture:** User → S3:53 (AdGuard) → backhaul tunnel (10.10.11.2) → S2 (tinyproxy/dnsmasq) → Cloudflare/Google DNS.

**Key config:**
```yaml
dns:
  bind_hosts: [0.0.0.0]
  port: 53
  upstream_dns: ["10.10.11.2"]
  bootstrap_dns: ["10.10.11.2"]
  upstream_mode: fastest_addr
  serve_plain_dns: true
```

**Gaming rewrites were removed** — they pointed gaming domains to S2's IP (91.107.145.209), but S2 public IP is unreachable from Iran. Without rewrites, domains resolve to real IPs which work directly.

**DoT/DoH:** AdGuard on ports 853 (DoT) and 443 (DoH). DoH requires valid TLS cert (self-signed gives 400).