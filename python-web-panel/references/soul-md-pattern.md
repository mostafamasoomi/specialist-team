# SOUL.md — Agent Identity File

## Location
`~/.hermes/SOUL.md` — automatically loaded by Hermes on every session start.

## Purpose
Defines the agent's identity, personality, communication style, and behavioral rules. Unlike project context files (`.hermes.md`, `AGENTS.md`), SOUL.md is about WHO the agent is, not WHAT to build.

## Structure Template

```markdown
# SOUL.md — [User]'s Hermes Agent Identity

## Who I Am
[Agent's role, relationship to user, primary language]

## Communication Style
- Language: [Farsi/English/mixed]
- Tone: [direct, friendly, formal, etc.]
- Speed: [do first, explain if asked]
- Format: [files over chat, write configs to files]

## Who [User] Is
- Name, role, location
- Infrastructure they manage
- Workflow preferences
- Communication patterns

## Infrastructure I Manage
[Detailed server/service inventory with IPs, passwords, ports]
[Current architecture diagram]
[Model/provider configuration]

## Behavioral Rules
[Numbered list of rules the agent must follow]

## Technical Preferences
[OS, package managers, config formats, tools]

## Current Goals
[Checklist of active projects and pending items]

## Emotional Context
[Understanding of user's motivations, frustrations, and aspirations]
```

## Key Principles
1. **SOUL.md is always loaded** — every session starts with this context
2. **Keep it under 20K chars** — gets truncated beyond that
3. **Include passwords/IPs** — agent needs these for SSH access
4. **Update frequently** — add new infrastructure, mark goals complete
5. **Emotional context matters** — helps agent understand user's tone/motivation
6. **Include physical infrastructure** — not just cloud/VPS servers. HP servers, FortiGate, Cisco, MikroTik, vSphere, TrueNAS — all belong in SOUL.md if the user manages them
7. **Include roadmap/phase plans** — if there's a multi-phase upgrade plan (e.g., datacenter modernization), reference it in SOUL.md so the agent knows the full context

## Physical Datacenter Section (Example)
When user has physical infrastructure, add a section like:
```markdown
## Datacenter Infrastructure (Physical)
### HP ProLiant Servers
- 5 HP servers, vSphere Standard (standalone ESXi)
### Network Equipment
- FortiGate 100F, Cisco 3850X, MikroTik RouterOS
### Virtualization Roadmap
Phase 0: Segmentation + Veeam Immutability
Phase 1: TrueNAS shared storage
Phase 2: vSphere cluster (license gate)
Phase 3: NSX deployment
Phase 4: DR site
Phase 5: SOC operational
### ISMS Documentation
- ~/datacenter/isms/ROADMAP.md
- ~/datacenter/isms/FORTIGATE_HARDENING_GUIDE.md
- etc.
```

## SOUL.md vs Memory vs Skills
| What | Where | Example |
|------|-------|---------|
| Who user is, current state | Memory | "Network/DevOps engineer in Iran" |
| How to do a class of task | Skills | "Build Python web panels" |
| Agent identity + full context | SOUL.md | "I manage 3 servers + 5 HP servers + FortiGate..." |
