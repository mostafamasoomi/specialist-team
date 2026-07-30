# Reusable patterns from infrastructure plan audits

## Safe cleanup

- Inventory all plan files before moving anything.
- Preserve a dated archive and a cleanup manifest with restore instructions.
- Keep canonical governance documents separate from historical reference material.

## Canonical panel planning

For SOC/admin panels, define: collectors, normalization, storage/index, API, UI, alerting, retention, redaction, RBAC, audit trail, and admin handoff. Start with one real event flowing end-to-end; add packet-flow metadata and Wazuh correlation after the slice is proven.

For AI/API panels, record provider, model, request ID, latency, status, retry count, token usage, quota reservation/settlement, and error class. Never silently change provider/model.

## Drift examples to detect

- Old IPs or server roles in active plans
- Provider names no longer recognized by Hermes
- Status tables claiming complete while checkboxes remain open
- Credentials in Markdown plans
- Cron jobs pinned to old model/provider snapshots
- Workers sharing a task without owner/reviewer/evidence
