# FreeLLMAPI Deployment Reference

## Project Overview

**Repo:** https://github.com/tashfeenahmed/freellmapi
**Type:** Node.js monorepo (npm workspaces) — Express server + Vite client + SQLite
**Version:** 0.2.1
**Purpose:** Local OpenAI-compatible API proxy that routes requests to 65+ free/paid LLM providers

## Architecture

```
freellmapi/
├── server/     # Express + TypeScript + SQLite (better-sqlite3 + Drizzle ORM)
├── client/     # Vite React SPA dashboard
├── shared/     # Shared types/utils
├── desktop/    # Electron desktop app wrapper
└── docker/     # Docker support files
```

## Full Setup Sequence

```bash
# 1. Clone
git clone https://github.com/tashfeenahmed/freellmapi.git
cd freellmapi

# 2. Generate encryption key and create .env
ENCRYPTION_KEY=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
cat > .env << EOF
ENCRYPTION_KEY=${ENCRYPTION_KEY}
PORT=3001
HOST_BIND=0.0.0.0
REQUEST_ANALYTICS_RETENTION_DAYS=90
REQUEST_ANALYTICS_MAX_ROWS=100000
EOF

# 3. Install dependencies (monorepo — do NOT cd into server/)
npm install

# 4. Build server
npm run build:server

# 5. Run database migrations (creates SQLite DB + seeds 25 models)
npm run db:migration:up
# Output includes your unified API key — SAVE IT

# 6. Start server
npm run dev -w server
# Or for production:
cd server && npm start
```

## API Key

During migration, a **unified API key** is generated and printed:
```
Your unified API key: freellmapi-<hex>
```
This key authenticates all `/v1/*` proxy requests.

## Dashboard Auth

The dashboard requires a user account:
```bash
# First-run setup (only works when zero users exist)
curl -X POST http://127.0.0.1:3001/api/auth/setup \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"securepassword123"}'
# Returns: {"token":"...","email":"admin@example.com"}

# Login
curl -X POST http://127.0.0.1:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"securepassword123"}'
```

## Provider API Keys (Free Tiers)

Add via dashboard or API:
```bash
curl -X POST http://127.0.0.1:3001/api/keys \
  -H "Authorization: Bearer <dashboard-token>" \
  -H "Content-Type: application/json" \
  -d '{"platform":"groq","key":"gsk_..."}'
```

### Supported Free Providers

| Provider | Platform ID | Free Tier | Get Key |
|----------|-------------|-----------|---------|
| Groq | `groq` | ✅ Generous | console.groq.com |
| Google AI | `google` | ✅ Generous | aistudio.google.com |
| NVIDIA NIM | `nvidia` | ✅ Free credits | build.nvidia.com |
| Cerebras | `cerebras` | ✅ Free | cloud.cerebras.ai |
| Cohere | `cohere` | ✅ Free tier | dashboard.cohere.com |
| Mistral | `mistral` | ✅ Free tier | console.mistral.ai |
| Cloudflare Workers AI | `cloudflare` | ✅ Free | dash.cloudflare.com |
| OpenRouter | `openrouter` | ✅ Some free models | openrouter.ai |
| GitHub Models | `github` | ✅ Free | github.com/settings/tokens |
| HuggingFace | `huggingface` | ✅ Free inference | huggingface.co/settings/tokens |
| SiliconFlow | `siliconflow` | ✅ Free tier | cloud.siliconflow.cn |
| Zhipu (GLM) | `zhipu` | ✅ Free tier | open.bigmodel.cn |
| Qwen (DashScope) | `qwen` | ✅ 1M tokens/model | bailian.console.alibabacloud.com |
| DeepSeek | `deepseek` | ✅ Near-free | platform.deepseek.com |
| OmniRoute | `omniroute` | ✅ 50+ free tiers (local) | No key needed (keyless) |
| Ollama | `ollama` | ✅ Local (no key) | Run ollama locally |

## Available Models (65+)

### Auto & Fusion
- `auto` — Router picks best available model
- `fusion` — Panel of models answer in parallel, judge synthesizes

### Major Models
- DeepSeek V4 Pro/Flash, Qwen3 Coder 480B, Gemini 3.5 Flash
- Llama 4 Maverick/Scout, Mistral Large 3, GPT-4.1
- GLM-5.1, Nemotron 3 Ultra 550B, Command-A
- Gemma 4 31B, Hermes 3 405B, Codestral, Devstral

## API Endpoints

| Endpoint | Auth | Description |
|----------|------|-------------|
| `GET /api/ping` | None | Health check |
| `GET /api/auth/status` | None | Dashboard auth status |
| `POST /api/auth/setup` | None | First-run user creation |
| `POST /api/auth/login` | None | Dashboard login |
| `GET /api/keys` | Dashboard | List provider API keys |
| `POST /api/keys` | Dashboard | Add provider API key |
| `GET /api/models` | Dashboard | List all models |
| `GET /v1/models` | Unified API key | OpenAI-compatible model list |
| `POST /v1/chat/completions` | Unified API key | OpenAI-compatible chat |
| `POST /v1/messages` | Unified API key | Anthropic-compatible chat |

## Key Routes (from app.ts)

```
/api/auth/*      — Dashboard auth (public bootstrap, then session-based)
/api/keys/*      — Provider API key management (requireAuth)
/api/models/*    — Model configuration (requireAuth)
/api/profiles/*  — User profiles (requireAuth)
/api/fallback/*  — Fallback config (requireAuth)
/v1/*            — OpenAI-compatible proxy (unified API key)
```

## Common Issues

1. **"Invalid API key" on /v1/models** — Use the full unified API key from migration output
2. **"Authentication required" on /api/* routes** — Need dashboard session token, not unified API key
3. **All models show `no_key`** — Add at least one provider API key via dashboard or API
4. **Server won't start** — Check `.env` exists and `ENCRYPTION_KEY` is set (64-char hex)
5. **Build fails** — Run `npm install` first, then `npm run build:server`
6. **"Encryption key not initialized" on API key add** — The encryption key is only set during migration. If migration was already applied, restart doesn't call `initEncryptionKey()`. Fix: patch `server/src/index.ts` to add `import { initEncryptionKey } from './lib/crypto.js'` and call `initEncryptionKey(db)` after `initDb()`.

## Critical Fix: Encryption Key on Restart

The server's `index.ts` does NOT call `initEncryptionKey()` at startup — it's only called inside the migration's `up()` function. Once the migration is applied, subsequent restarts never initialize the key, causing "Encryption key not initialized" errors when adding API keys.

**Fix:** Patch `server/src/index.ts`:
```typescript
import { initEncryptionKey } from './lib/crypto.js';
// ... in main():
const db = initDb();
initEncryptionKey(db);  // ADD THIS LINE
```

## Bare-Metal vs Docker Host Binding

- Docker: uses `HOST_BIND=0.0.0.0` (from docker-compose.yml)
- Bare-metal: set `HOST=0.0.0.0` in `.env` (server reads `process.env.HOST`)
- Default is `::` (dual-stack IPv6+IPv4) — change to `0.0.0.0` for IPv4-only

## Firewall

UFW with default DROP policy blocks new ports. After starting server:
```bash
ufw allow 3001/tcp
```

## Adding Provider Keys (Redaction Workaround)

The terminal tools redact API keys in output. Options:
1. **Dashboard UI** — open `http://<server-ip>:3001`, login, add keys via Keys page
2. **Script file** — write a setup script to `/tmp/`, have user run it manually
3. **Direct curl** — user runs curl commands themselves with their actual keys

## Adding New Providers to the Codebase

When the user wants to add a new OpenAI-compatible provider (e.g., Qwen/DashScope, DeepSeek):

### Step 1: Add Platform Type

Edit `shared/types.ts` — add to the `Platform` union:
```typescript
// qwen - OpenAI-compatible. New users get 1M free tokens per model.
| 'qwen'
// deepseek - OpenAI-compatible. Near-free pricing.
| 'deepseek'
```

### Step 2: Register Provider

Edit `server/src/providers/index.ts` — add before the Custom provider placeholder:
```typescript
// Qwen (DashScope) — OpenAI-compatible
register(new OpenAICompatProvider({
  platform: 'qwen',
  name: 'Qwen (DashScope)',
  baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
}));

// DeepSeek — OpenAI-compatible
register(new OpenAICompatProvider({
  platform: 'deepseek',
  name: 'DeepSeek',
  baseUrl: 'https://api.deepseek.com/v1',
}));

// OmniRoute — Local keyless provider (no API key needed)
register(new OpenAICompatProvider({
  platform: 'omniroute',
  name: 'OmniRoute',
  baseUrl: 'http://127.0.0.1:20128/v1',
  keyless: true,
}));
```

**Keyless providers** (OmniRoute, Pollinations, OVH, Kilo) set `keyless: true` so no Authorization header is sent. The Keys page stores a sentinel row so routing treats it as configured.

### Step 3: Rebuild and Restart

```bash
cd ~/freellmapi && npm run build
# Kill old process, restart with tsx
kill $(pgrep -f "tsx server/src/index.ts")
cd ~/freellmapi && node --require ./node_modules/tsx/dist/preflight.cjs \
  --import "file://$(pwd)/node_modules/tsx/dist/loader.mjs" server/src/index.ts &
# Verify
curl -s http://127.0.0.1:3001/api/ping
```

### Free AI API Research Sources

| Source | URL | Notes |
|--------|-----|-------|
| **cheahjs/free-llm-api-resources** | github.com/cheahjs/free-llm-api-resources | 24k⭐ curated list of legitimate free LLM APIs |
| **zukixa/cool-ai-stuff** | github.com/zukixa/cool-ai-stuff | 1.2k⭐ community/reverse-engineered free APIs |
| **Alibaba Cloud Model Studio** | bailian.console.alibabacloud.com | 1M free tokens/model for new users |
| **DeepSeek Platform** | platform.deepseek.com | Near-free pricing, initial credits |
| **Groq Console** | console.groq.com | Free tier, generous limits |
| **Google AI Studio** | aistudio.google.com | Free tier, rate-limited |
| **OpenRouter** | openrouter.ai | Some free models with :free suffix |

## Model Availability Notes (June 2026)

- **Groq**: llama-3.3-70b, llama-3.1-8b-instant, compound, GPT-OSS models — generally available
- **Mistral**: mistral-large, mistral-medium, mistral-small, codestral, devstral — generous free tier
- **Google**: gemini-2.5-flash rate-limited on free tier (~20 RPD), gemma-4-31b-it works
- **Cerebras**: gpt-oss-120b available, others may be rate-limited
- **OpenRouter**: llama-3.3-70b-instruct:free, gpt-oss models:free available
- **Cloudflare**: gpt-oss-120b available, others rate-limited on free tier
- **Pollinations**: openai-fast — keyless, always available
- **NVIDIA**: llama-3.3-70b-instruct works, others credit-limited
- **Qwen (DashScope)**: 1M free tokens/model for new users; Qwen3-Max, Qwen3-Plus, Qwen3-Coder available
- **DeepSeek**: Near-free pricing; DeepSeek-V3, DeepSeek-R1, DeepSeek-Coder available
- **OmniRoute**: Local gateway (port 20128) aggregating 231 providers with 50+ free tiers. Added as `keyless: true` provider at `http://127.0.0.1:20128/v1`. Free models: `auto/best-free`, `auto/best-coding`, `oc/big-pickle`, `oc/deepseek-v4-flash-free`, `tllm/claude_opus_4`, `ddgw/gpt-4o-mini`, etc.

## OmniRoute Integration

OmniRoute is a local OpenAI-compatible gateway that aggregates 231+ providers. Install with:
```bash
# Add swap if VPS has ≤2GB RAM (SWC Bus error without it)
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
# Clone and install
git clone --depth 1 https://github.com/diegosouzapw/OmniRoute.git /root/OmniRoute
cd /root/OmniRoute && npm install
# Configure .env (generate secrets)
# Start: npm run dev (runs on port 20128 by default)
```

Add to FreeLLMAPI as keyless provider:
```typescript
// In server/src/providers/index.ts
register(new OpenAICompatProvider({
  platform: 'omniroute',
  name: 'OmniRoute',
  baseUrl: 'http://127.0.0.1:20128/v1',
  keyless: true,
}));
```

## Agent-Reach (Internet Access for AI Agents)

Python CLI that gives AI agents internet access (YouTube, Twitter, RSS, web search, GitHub, Bilibili):
```bash
pip install -e /root/Agent-Reach
python3 -m agent_reach.cli doctor     # Check status
python3 -m agent_reach.cli install    # Auto-configure
```

Supports: YouTube subtitles, RSS/Atom feeds, web pages (via Jina Reader), V2EX, Bilibili search.
Optional: Twitter (cookie auth), Reddit, XHS, GitHub (gh CLI), web search (mcporter + Exa MCP).
