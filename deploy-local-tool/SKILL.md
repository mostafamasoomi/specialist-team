---
name: deploy-local-tool
description: Clone, install, and run local Node.js/Python tools and web servers.
version: 0.1.0
author: Hermes
platforms: [linux, macos, windows]
metadata:
  hermes:
    tags: [deploy, install, setup, nodejs, python, server, local-tool, proxy]
---

# Deploy Local Tool

Install and run a local tool, server, or web app from a Git repo. Covers Node.js monorepos (npm workspaces), Python projects, and Docker-based tools. Focuses on getting from clone → running server with working API.

## When to Use

- User says "install this", "run this on server", "set this up", "clone and use"
- User pastes a GitHub URL and wants it running locally
- User wants a local API proxy, LLM server, or web tool deployed

## Prerequisites

- `git` for cloning
- `node` + `npm` (for Node.js projects) OR `python3` + `pip`/`uv` (for Python projects)
- `docker` + `docker compose` (for containerized tools)

## How to Run

### Step 1: Identify the Project Type (CRITICAL — do this FIRST)

Before doing anything, read the repo root for project type indicators:

| Signal | Type | Action |
|--------|------|--------|
| `package.json` with `workspaces` | Node.js monorepo | `npm install` at root |
| `package.json` without workspaces | Node.js single package | `npm install` |
| `requirements.txt` or `pyproject.toml` | Python | `pip install -r requirements.txt` or `uv sync` |
| `Dockerfile` + `docker-compose.yml` | Docker | `docker compose up -d` |
| `Cargo.toml` | Rust | `cargo build --release` |
| `go.mod` | Go | `go build ./...` |

**Do NOT guess.** Read `package.json` (or equivalent) first. If you see `workspaces`, it's a monorepo — install at root, not in subdirectories.

### Step 2: Clone and Install

```bash
# Clone
git clone <repo-url> && cd <repo-name>

# Node.js monorepo
npm install

# Node.js single package
npm install

# Python
pip install -r requirements.txt  # or: uv sync

# Docker
docker compose up -d
```

### Step 3: Environment Setup

```bash
# Check for .env.example
cat .env.example > .env
# Generate any required keys (encryption, secrets, etc.)
# Edit .env with required values
```

### Step 4: Build (if needed)

```bash
# Node.js
npm run build

# Or dev mode (includes build)
npm run dev
```

### Step 5: Database Migrations (if applicable)

```bash
# Check for migration scripts in package.json
npm run db:migration:up  # or equivalent
```

### Step 6: Start and Verify

```bash
# Start server (foreground for debugging, background for production)
npm run dev  # or: npm start

# Verify it's running
curl http://127.0.0.1:<port>/api/ping  # or equivalent health endpoint
```

## Quick Reference

| What | Command |
|------|---------|
| Identify project type | `cat package.json \| head -20` (or check for pyproject.toml, Dockerfile) |
| Install Node.js deps | `npm install` (at repo root for monorepos) |
| Build | `npm run build` |
| Run migrations | `npm run db:migration:up` |
| Start dev server | `npm run dev` |
| Health check | `curl http://127.0.0.1:<port>/api/ping` |
| Check available models | `curl -H "Authorization: Bearer <key>" http://127.0.0.1:<port>/v1/models` |

## Procedure

1. **Read the repo root** — identify `package.json`, `pyproject.toml`, `Dockerfile`, etc.
2. **Clone** — `git clone <url> && cd <dir>`
3. **Install deps** — `npm install` (Node.js) or `pip install` (Python) at the correct level
4. **Create `.env`** from `.env.example` — generate any required keys
5. **Build** — `npm run build` or equivalent
6. **Run migrations** if DB exists — check `package.json` scripts for `db:migration:*`
7. **Start server** — `npm run dev` or `npm start`
8. **Verify** — hit health endpoint, confirm response

## Pitfalls

- **Don't run `npm install` in subdirectories** of monorepos — the root `package.json` workspaces handle everything
- **Don't use `python setup.py install`** on Node.js projects — always check `package.json` first
- **Don't skip `.env` setup** — many servers fail silently without required env vars
- **Don't run `npm start` before `npm run build`** on TypeScript projects — the `dist/` folder won't exist
- **Background processes** — use `terminal(background=true)` for long-running servers, not `&` in foreground commands
- **Repeated user messages** — if the user repeats the same request, something failed silently. Check process output and server logs before retrying
- **Encryption key not initialized** — some projects (e.g. freellmapi) only call `initEncryptionKey()` during migration, not at server startup. If migration was already applied, the key is never loaded on restart. Fix: patch the server entry point to call it after `initDb()`.
- **API keys redacted by system** — the terminal/file tools redact secrets in output. If you need to add API keys programmatically, write a script file for the user to run, or direct them to the dashboard UI. Do not attempt to pass redacted keys through curl/python scripts.
- **HOST vs HOST_BIND** — `HOST_BIND` is Docker-only. For bare-metal, set `HOST=0.0.0.0` in `.env`. The server reads `process.env.HOST`, not `HOST_BIND`.
- **Firewall blocks new ports** — UFW with default DROP policy blocks newly opened services. Run `ufw allow <port>/tcp` after starting a server on a new port.
- **Always create a systemd service** — User expects services to survive restarts. Create `/etc/systemd/system/<name>.service` with `Restart=always` and `systemctl enable` it. Do this proactively, not when asked.
- **Next.js/SWC Bus error on low-RAM VPS** — `@swc/core` postinstall crashes with "Bus error (core dumped)" on VPS with ≤2GB RAM and no swap. Fix: add 2GB swap before `npm install`: `fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile`. Persist with `/swapfile none swap sw 0 0` in `/etc/fstab`. This affects any Next.js 16+ project (OmniRoute, etc.).
- **`hermes config set` replaces lists** — When setting `custom_providers`, always include ALL existing providers. The command replaces the entire list, it does not append.
- **Hermes custom providers showing 0 models** — Custom providers may need an explicit `models:` map/list in `~/.hermes/config.yaml`; endpoint registration alone can appear in the provider menu with `0 models`. For OpenAI-compatible proxies, verify `/v1/models` with the exact full API key, then populate `custom_providers[*].models` from returned model IDs.
- **Never save abbreviated API keys** — Secret redaction can turn a real key into a display placeholder like `freell...3ea`. Do not write placeholders into `.env`; retrieve the real key from its source (dashboard, DB settings row, or user paste) and verify length/prefix/suffix without printing the full value.
- **Custom provider key env must match the working credential** — If a provider base URL works through `OPENAI_API_KEY` but `BYNARA_API_KEY` returns 401, set `key_env` to the working env var rather than the provider's display name. Always test `<base_url>/models` using the configured env key before telling the user it is ready.
- **`read_file` adds line numbers (`N|`) when used in `execute_code`** — The `read_file()` helper prefixes each line with `N|`. If you pipe that output to a remote server via SSH, the line numbers get written into the remote file, corrupting it. Fix: use `cat /local/path` piped through SSH instead of `read_file()` output. Example: `cat /root/admin-panel/main.py | sshpass -p '...' ssh ... 'cat > /remote/path/main.py'`. For small files, `base64` encode from local disk also works. Never use `read_file()` output as file content for remote deployment.
- **Push-through-tunnel requires UFW rule on destination** — When deploying a push model (server A pushes stats to server B via backhaul tunnel), server B's firewall must allow the push port from the tunnel subnet. Pattern: `ufw allow from 10.10.X.0/24 to any port 8080/tcp` on the destination. ICMP/ping works through the tunnel even without TCP rules — don't assume connectivity from a successful ping. Test with `curl` to the tunnel IP.

## Verification

```bash
# Health check
curl -s http://127.0.0.1:<port>/api/ping
# Expected: {"status":"ok","timestamp":"..."}

# List models (if LLM proxy)
curl -s -H "Authorization: Bearer <key>" http://127.0.0.1:<port>/v1/models
# Expected: {"object":"list","data":[...]}
```

## Codebase intelligence tools

For codebase-memory-mcp (knowledge graph for AI agents), see `references/codebase-memory-mcp.md`.
For Agent-Reach (internet access for AI agents), see `references/agent-reach.md`.

## Multi-Server Push Model

For deploying a hub-and-spoke admin panel where remote servers push stats through backhaul tunnels, see `references/multi-server-push-model.md`. Covers the full architecture, file templates, firewall rules, and systemd setup.

## Batch Skill Installation

For installing skills from multiple GitHub repos onto Hermes bots (clone → extract SKILL.md → fallback chain → install → sync to remote), see `references/batch-skill-installation.md`.

## freellmapi-Specific Reference

For the freellmapi project specifically, see `references/freellmapi-deployment.md`.
For Hermes custom provider integration, see `references/hermes-integration.md`.
For OmniRoute local gateway integration, see `references/omniroute-integration.md`.
