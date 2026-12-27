# Phase 8N Owner Approval Matrix

Date: 2026-12-25

| Decision | Owner approval needed? | Notes |
|---|---:|---|
| Publishing accumulated application changes | Yes | Worktree has 147 non-ignored changed paths; no commit/push performed. |
| Selecting final release scope (app code vs docs/audit artifacts vs local-only) | Yes | Use `PHASE_8N_RELEASE_SCOPE_MANIFEST.md`. |
| Authentication migration / role-verification hardening decision | Yes | See `PHASE_8N_AUTHENTICATION_MIGRATION_DECISIONS.md`; no major migration implemented. |
| Provisioning Atlas staging (separate cluster/DB/user/network) | Yes | DB must be `retail_cash_supplies_staging`; no prod data. |
| Provisioning Render staging backend | Yes | Separate service; staging-only env/secrets. |
| Provisioning Vercel Preview staging frontend | Yes | Preview only; explicit staging API/site URL. |
| Supplying staging credentials/hosts via secure channel (not chat/Git) | Yes | JWT/DB/admin setup/API host/site URL etc. |
| Staging Android signing approach / keystore handling / release-build verification | Yes | No signing material rotated/exposed; guard not execution-tested. |
| Physical-device QA execution | Yes | No device available/used. |
| Enabling real email/image/analytics/monitoring providers | Yes | Keep disabled until separately approved. |
| Production deployment / production data changes | Separate explicit approval | Not authorized by Phase 8N. |
