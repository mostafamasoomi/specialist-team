---
name: verified-task
description: >
  Goal-based task execution with 3 independent AI reviewers (Gemini, Mistral, Tencent).
  Executes work, then verifies with 3 models from different angles before delivering.
  Use when: user says "verified task", "daur", "داور", or wants multi-model verification.
trigger:
  - verified task
  - داور
  - 3 reviewer
  - goal loop
  - verify work
---

# Verified Task — 3-Reviewer Goal Loop

## Overview
Execute a task, then verify the result with 3 independent AI models before delivering.
Each reviewer checks from a different angle. Only deliver when all 3 approve.

## When to Use
- User says: "verified task: [description]" or "داور: [description]"
- User wants multi-model verification before delivery
- Complex/risky tasks that need cross-checking

## Workflow

### Step 1: Execute the task
Do the work normally. Gather the result.

### Step 2: Run 3-way review
```bash
echo '{"task":"TASK_DESCRIPTION","result":"WORK_RESULT"}' | python3 ~/.hermes/scripts/review_3way.py
```
Or for file-based review:
```bash
python3 ~/.hermes/scripts/review_3way.py --task "TASK_DESCRIPTION" --file /path/to/result.md
```

### Step 3: Interpret results
The script outputs JSON with:
- `final_verdict`: ✅ PASS / ⚠️ REVISE / ❌ FAIL
- `avg_score`: 1-10 average across reviewers
- `reviewers[]`: individual verdicts with issues and suggestions

### Step 4: Act on verdict
- **PASS (all 3 agree)**: Deliver the result to user
- **REVISE (any reviewer)**: Fix the issues, re-review (max 2 loops)
- **FAIL (any reviewer)**: Show feedback to user, ask for guidance
- **ERROR (API failure)**: Retry once, then deliver with warning

### Step 5: Delivery format
Show to user:
```
## ✅ کار انجام شد + تایید ۳ داور

[Task result]

### نتیجه داوری:
- 🔍 داور دقت (Gemini): PASS 8/10
- ⭐ داور کیفیت (Mistral): PASS 7/10  
- 🛡️ داور امنیت (Tencent): PASS 9/10
- میانگین: 8.0/10
```

## The 3 Reviewers

| داور | مدل | زاویه بررسی |
|---|---|---|
| 🔍 داور دقت | Gemini 2.5 Flash (freellmapi-local) | صحت، منطق، تناقضات |
| ⭐ داور کیفیت | Mistral Large (bynara) | ساختار، best practices، کامل بودن |
| 🛡️ داور امنیت | Tencent Hy3 (bynara) | امنیت، edge cases، failure modes |

## Script Location
`~/.hermes/scripts/review_3way.py`



## Artifact-Based Judge Gate

For UI clones, plans, and other visual deliverables, textual reviewer summaries are not enough. The reviewer must inspect the actual artifact and reference, with evidence:

- reference URL and clone URL/path
- identical viewport sizes and scroll positions
- screenshots or reproducible browser captures
- computed-style/DOM checks for key elements
- interaction states (scroll, hover, click, time-driven animation)
- build/typecheck output separately from visual fidelity

Classify findings as `critical`, `major`, or `minor`. A build passing is not a visual PASS. If `critical` or `major` findings remain, the result is `REVISE`; implement fixes and run the judge again. Keep the judge independent from the implementer, and do not report PASS based on an agent's self-report. For WebGL/canvas, require program/shader or runtime evidence; screenshot-only approval cannot establish equivalence.
- Rate limits: freellmapi may hit 429. Script handles this (ERROR verdict). Retry after a minute.
- Long results: keep result text under 5000 chars for fast review.
- Max 2 revision loops: if still REVISE after 2 fixes, escalate to user.
- Don't review trivial tasks: use this for complex work, not simple commands.
