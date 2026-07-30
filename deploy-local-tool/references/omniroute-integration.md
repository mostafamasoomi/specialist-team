# OmniRoute Local Integration

## What is OmniRoute

OmniRoute is a local OpenAI-compatible AI gateway that aggregates 231 providers (50+ free tiers) through one endpoint. Runs on port 20128 by default. No API key needed for local access.

- **Repo:** https://github.com/diegosouzapw/OmniRoute
- **Install:** `npm install` in `/root/OmniRoute/`
- **Run:** `npm run dev` (dev mode) or `npm run build && npm run start`
- **Port:** 20128 (configurable in `.env` via `PORT=20128`)
- **Dashboard:** http://localhost:20128/dashboard
- **API:** http://localhost:20128/v1/models, http://localhost:20128/v1/chat/completions

## Adding OmniRoute to Hermes

### Step 1: Append to custom_providers in config.yaml

**Do NOT use `hermes config set`** — it replaces the entire list. Instead, append directly:

```bash
cat >> ~/.hermes/config.yaml << 'EOF'
  - name: omniroute
    base_url: http://127.0.0.1:20128/v1
    key_env: OMNIRoute_KEY
    models:
      auto/best-free: {}
      auto/best-coding: {}
      auto/best-reasoning: {}
      auto/best-fast: {}
      auto/best-vision: {}
      auto/coding: {}
      auto/fast: {}
      auto/cheap: {}
      auto/smart: {}
      auto/claude-opus: {}
      auto/claude-sonnet: {}
      auto/reasoning: {}
      oc/big-pickle: {}
      oc/deepseek-v4-flash-free: {}
      oc/nemotron-3-super-free: {}
      oc/qwen3.6-plus-free: {}
      oc/minimax-m3-free: {}
      ddgw/gpt-4o-mini: {}
      ddgw/gpt-5-mini: {}
      ddgw/claude-3-5-haiku-20241022: {}
      ddgw/llama-4-scout: {}
      ddgw/o3-mini: {}
      tllm/GPT_5_4: {}
      tllm/claude_opus_4: {}
      tllm/claude_sonnet_4: {}
      tllm/deepseek_v4: {}
      tllm/gemini_3_flash: {}
      tllm/gemini_3_pro: {}
EOF
```

### Step 2: Validate YAML

```bash
python3 -c "import yaml; yaml.safe_load(open('/root/.hermes/config.yaml')); print('OK')"
```

### Step 3: Verify

```bash
python3 -c "
import yaml
with open('/root/.hermes/config.yaml') as f:
    cfg = yaml.safe_load(f)
for p in cfg.get('custom_providers', []):
    print(f\"{p['name']}: {len(p.get('models',{}))} models\")
"
```

### Step 4: Use in session

```
/model omniroute/auto/best-free
```

## Keyless provider setup

OmniRoute is keyless for local access. In FreeLLMAPI, register with `keyless: true`:

```typescript
register(new OpenAICompatProvider({
  platform: 'omniroute',
  name: 'OmniRoute',
  baseUrl: 'http://127.0.0.1:20128/v1',
  keyless: true,
}));
```

## Free model tiers available

| Model | Provider | Best for |
|-------|----------|----------|
| `auto/best-free` | Auto-select | General use |
| `auto/best-coding` | Auto-select | Code generation |
| `auto/best-reasoning` | Auto-select | Complex reasoning |
| `oc/big-pickle` | OpenCode | General |
| `oc/deepseek-v4-flash-free` | DeepSeek | Fast inference |
| `oc/nemotron-3-super-free` | NVIDIA | Large context |
| `oc/qwen3.6-plus-free` | Qwen | Multimodal |
| `ddgw/gpt-4o-mini` | DuckDuckGo | Vision |
| `ddgw/claude-3-5-haiku` | DuckDuckGo | Fast |
| `tllm/claude_opus_4` | TheOldLLM | Premium free |
| `tllm/GPT_5_4` | TheOldLLM | Premium free |

## Pitfalls

1. **npm install needs swap on low-RAM VPS** — @swc/core crashes with Bus error on ≤2GB RAM. Add 2GB swap first.
2. **Don't use `hermes config set custom_providers`** — it replaces the entire list. Append to config.yaml directly.
3. **OmniRoute runs in dev mode** — `npm run dev` is fine for local use. Build (`npm run build`) takes 5+ minutes on small VPS.
4. **DuckDuckGo models may rate-limit** — use `oc/` or `tllm/` prefixed models for more reliable free access.
5. **Port 20128 conflict** — check with `ss -tlnp | grep 20128` before starting.
