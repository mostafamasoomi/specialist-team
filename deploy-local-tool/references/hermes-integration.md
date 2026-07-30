# FreeLLMAPI + Hermes Integration

## Adding FreeLLMAPI as a Hermes Custom Provider

### Step 1: Add to config.yaml

```bash
hermes config set custom_providers '[
  {"name":"byNara","base_url":"https://router.bynara.id/v1","key_env":"BYNARA_API_KEY"},
  {"name":"freellmapi","base_url":"http://<SERVER_IP>:3001/v1","key_env":"FREELLMAPI_API_KEY"}
]'
```

**IMPORTANT:** Always include existing providers (like byNara) when setting custom_providers — `hermes config set` replaces the entire list, not appends.

### Step 2: Add API key to .env

```bash
echo 'FREELLMAPI_API_KEY=<your-unified-api-key>' >> ~/.hermes/.env
```

### Step 3: Verify

```bash
grep "freellmapi" ~/.hermes/config.yaml
grep "FREELLMAPI" ~/.hermes/.env
```

### Step 4: Use in session

```bash
hermes model
# Select: custom:freellmapi
# Pick a model like: mistral-large-latest
```

## Persistence Checklist

- [ ] FreeLLMAPI systemd service enabled: `systemctl enable freellmapi`
- [ ] API key in `~/.hermes/.env` (persists across restarts)
- [ ] Custom provider in `~/.hermes/config.yaml` (persists across restarts)
- [ ] Provider keys in FreeLLMAPI SQLite DB (persists across restarts)

## Common Pitfall: Config Overwrite

When running `hermes config set custom_providers`, it **replaces** the entire list. Always include ALL providers:

```bash
# WRONG — overwrites byNara
hermes config set custom_providers '[{"name":"freellmapi",...}]'

# RIGHT — includes both
hermes config set custom_providers '[{"name":"byNara",...},{"name":"freellmapi",...}]'
```

## Common Pitfall: 0 Models in Hermes Model Picker

If a custom provider appears in `hermes model` but shows `0 models`, do not stop at endpoint registration. Hermes may need a `models:` map under each `custom_providers` entry.

1. Verify the endpoint itself with the exact full API key, not a redacted placeholder:

```bash
curl -s http://127.0.0.1:3001/v1/models \
  -H "Authorization: Bearer $FREELLMAPI_API_KEY"
```

2. If `/v1/models` returns 401, check that `.env` contains the full key, not a shortened display string such as `freell...3ea`.
3. Populate `models:` from the returned IDs:

```yaml
custom_providers:
- name: freellmapi
  base_url: http://<SERVER_IP>:3001/v1
  key_env: FREELLMAPI_API_KEY
  models:
    auto: {}
    mistral-large-3: {}
    llama-3.3-70b: {}
```

A provider’s display name does not have to match its env var. If `https://router.bynara.id/v1` works with `OPENAI_API_KEY` but returns 401 with `BYNARA_API_KEY`, configure `key_env: OPENAI_API_KEY` and verify `/v1/models` before declaring it ready.

## Model Availability (from this server's provider keys)

| Provider | Working Models | Rate Limits |
|----------|---------------|-------------|
| Groq | llama-3.3-70b, llama-3.1-8b-instant, compound, GPT-OSS | 30 RPM, 1000 RPD |
| Mistral | mistral-large, mistral-medium, mistral-small, codestral, devstral | 2 RPM shared pool |
| Google | gemma-4-31b-it | Rate-limited (~20 RPD) |
| Cerebras | gpt-oss-120b (key may need renewal) | 30 RPM |
