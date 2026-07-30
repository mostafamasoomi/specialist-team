# Multi-Model Debate Pattern

## When to Use
Major refactoring, architecture decisions, or when ted asks "بین ۳ تا مدل مختلف بررسی کنین".

## Pattern
Dispatch 3 parallel subagents with different expert roles:

1. **Backend Developer** — performance, security, scalability
2. **Frontend Developer** — UI/UX, responsive, accessibility
3. **DevOps/SRE** — monitoring, alerting, reliability

Each gets the same codebase context but different analysis focus.

## Dispatch Template
```python
delegate_task(tasks=[
    {"goal": "تو یه senior backend developer هستی. [specific analysis task]",
     "context": "[codebase description + known issues]",
     "toolsets": ["terminal", "file"]},
    {"goal": "تو یه senior frontend developer هستی. [specific analysis task]",
     "context": "[same codebase description]",
     "toolsets": ["terminal", "file"]},
    {"goal": "تو یه DevOps/SRE engineer هستی. [specific analysis task]",
     "context": "[same codebase description]",
     "toolsets": ["terminal", "file"]}
])
```

## Consolidation
After all 3 return:
1. Create a comparison table of findings
2. Identify consensus issues (flagged by all 3)
3. Prioritize: consensus > 2-agree > single-agent
4. Create refactoring plan from consolidated findings
5. Implement

## Real-World Results (SOC Panel Refactoring)
- **Input:** 456-line admin_panel.py with multiple critical issues
- **All 3 flagged:** No auth, single-threaded, auto-reload kills modals, hardcoded creds, no WebSocket
- **Backend unique:** SQLite concurrency, XSS in HTML gen, rate limiting needed
- **Frontend unique:** No responsive, no accessibility, typography inconsistent
- **DevOps unique:** No self-monitoring, no DR backup, logging suppressed
- **Output:** 1214 lines, ThreadingHTTPServer, Basic Auth, SSE, health monitoring, rate limiting, TTLCache, theme toggle, responsive tables
- **Improvement:** ~50% code increase, 7 critical fixes, 5 new features

## Key Rule
Always respond in Farsi when ted asks for analysis. Each subagent should output in Farsi with code examples.
