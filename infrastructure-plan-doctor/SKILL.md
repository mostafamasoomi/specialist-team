---
name: infrastructure-plan-doctor
version: "1.0.0"
description: "Use when auditing or redesigning multi-agent infrastructure plans, project roadmaps, or production execution workflows; reconciles plans with live state and enforces evidence, rollback, testing, and handoff gates."
author: Hermes Agent
license: MIT
metadata:
  hermes:
    tags: [planning, infrastructure, audit, multi-agent, rollback, evidence, release]
    related_skills: [plan, systematic-debugging, requesting-code-review, test-driven-development]
---

# Infrastructure Plan Doctor

## Overview

Use this class-level skill when a plan library has accumulated stale, duplicate, contradictory, or overly optimistic plans, especially across multiple Hermes profiles and servers. The goal is not to produce more documents; it is to create one evidence-backed execution path that is safe to run.

## When to Use

- Auditing plans against live servers, services, repositories, cron jobs, or provider routes
- Redesigning plans for a panel, API, AI application, SOC, or infrastructure system
- Cleaning up old plans without losing recoverability
- Preparing manager/worker agents for coordinated execution
- Preparing an administrator handoff

Do not use this for a simple one-file implementation or a purely theoretical architecture discussion.

## Operating sequence

1. **Inventory first.** Enumerate plans, statuses, owners, repositories, active services, cron jobs, profiles, and current configuration. Record timestamps and source paths. Completion criterion: every plan is classified as active, duplicate, stale, reference, or unknown.
2. **Reconcile with live state.** Probe the actual host/service/provider state. Mark stale IPs, provider names, model IDs, roles, and status claims explicitly; never silently correct historical documents. Completion criterion: a canonical inventory exists and every critical claim has a live check or is labeled historical.
3. **Separate audit from execution.** During the audit, do not restart services, alter firewall/SSH/DNS, or deploy code unless the user explicitly asks for execution. Completion criterion: audit changes are limited to plans, manifests, evidence, and non-production artifacts.
4. **Archive, do not destroy.** Move conflicting or obsolete plans into a dated archive and write a manifest with restore instructions. Preserve source artifacts and history. Completion criterion: no permanent deletion occurred and the active plan directory is unambiguous.
5. **Design the canonical plan.** Include goal/non-goals, baseline, architecture, dependencies, risks, owner/reviewer, bite-sized steps, expected results, failure conditions, rollback actions, validation matrix, acceptance criteria, and handoff requirements. Completion criterion: an implementer with no prior context can execute without guessing.
6. **Use vertical slices.** For panels/APIs/SOC systems, implement one real source through ingest/normalize/storage/API/UI/test before adding breadth. Prefer read-only first, then controlled mutations. Completion criterion: one end-to-end slice works against real data and has evidence.
7. **Assign roles explicitly.** The architect/release controller owns scope and final approval; manager integrates and reviews; backend worker owns APIs/data/observability; UI/QA worker owns interface/security/E2E. Completion criterion: every task has exactly one owner and one reviewer.
8. **Verify scientifically.** Reproduce first, distinguish facts from hypotheses, change one variable at a time, test the original symptom plus regression cases, and record request ID/provider/model/latency/status/usage for model routes. Completion criterion: acceptance tests and rollback evidence are saved.
9. **Prepare handoff.** Give the administrator a no-code checklist for business metadata, ownership, retention, zones, recipients, and dashboard labels. Completion criterion: admin can complete site-specific information without editing source or deployment files.

## Canonical artifact set

Every active project should contain:

```text
<project>/
├── PLAN.md
├── STATUS.md
├── EVIDENCE.md
├── DECISIONS.md
├── CHANGELOG.md
├── ROLLBACK.md
└── ADMIN_HANDOFF.md   # when an administrator will operate or complete it
```

`Telegram` is communication, not the source of truth. Secrets never belong in plans, evidence, or chat.

## Stable release gates

A release is not complete until:

- live baseline and dependency checks pass
- unit/contract/integration/E2E tests pass as applicable
- security checks cover auth, tenant isolation, input validation, redaction, rate limits, and exposed ports
- provider/model selection is explicit and not silently changed
- retry/failure behavior is bounded and observable
- backup restore and rollback are verified for medium/high risk changes
- degraded upstream states are shown as degraded, never falsely green
- evidence paths and timestamps are recorded
- reviewer approval and remaining risks are documented

## Multi-agent prompt pattern

Keep prompts short and role-specific. Give each agent the project path, task ID, allowed scope, acceptance criteria, and evidence destination. Require this return format:

```text
Changed paths:
Commands/tests:
Results:
Evidence path:
Risks/limitations:
Rollback status:
Next action:
```

Do not let all workers independently redesign the same system. One architect decides; one manager integrates; workers execute bounded tasks.

## Common pitfalls

1. **Green status without evidence:** convert it to historical or unverified status.
2. **Stale inventory treated as truth:** maintain one canonical inventory and mark old values stale.
3. **Deleting old plans:** archive with a manifest so recovery remains possible.
4. **Starting with broad feature work:** build a real vertical slice first.
5. **Dangerous commands in a generic plan:** require backup, access gate, one-host rollout, independent verification, and tested rollback.
6. **SOC scope explosion:** start with normalized event metadata and read-only search; defer payload capture and arbitrary remote actions.
7. **Admin handoff mixed with engineering:** separate business metadata entry from code/deployment changes.
8. **Token-heavy coordination:** use concise role prompts and persistent evidence files instead of repeating context in chat.

## Verification checklist

- [ ] Plans inventoried and classified
- [ ] Canonical inventory timestamped
- [ ] Stale/conflicting plans archived, not deleted
- [ ] Active plans contain owner/reviewer, rollback, acceptance tests, and evidence path
- [ ] Production was not changed during audit unless explicitly requested
- [ ] One end-to-end vertical slice defined
- [ ] Role prompts are bounded and non-overlapping
- [ ] Admin handoff is no-code and testable
- [ ] Final report states verified facts, unknowns, risks, and next action
