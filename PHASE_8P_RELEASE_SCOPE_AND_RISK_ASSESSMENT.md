# Phase 8P — Release Scope and Risk Assessment

Date: 2026-12-25
Branch / HEAD: `continue/mobile-phases-2-7` / `a9758b1` (unchanged)
Assessment type: documentation/risk review only. No code, config, schema, signing, deployment, or Git-state changes.

## 1. Release-scope reality (fresh Phase 8P inspection)

| Metric | Value |
|---|---|
| Staged files | **0** |
| Modified tracked files | **79** |
| Untracked non-ignored path entries | **86** |
| Total non-ignored porcelain entries | **165** |
| Individual untracked files (`git ls-files --others --exclude-standard`) | **136** |
| Tracked repository files | **177** |
| Ignored porcelain entries | **15** |

**Interpretation:** the worktree is a large, mixed release candidate containing Phase 1–8O code/config/report changes plus pre-existing work. It is not safe to publish ad hoc. The 165-entry scope must be split by owner decision into: (a) product code/config safe for release branch, (b) internal audit reports/docs to publish or keep internal, (c) generated/local artifacts to exclude.

## 2. Must-never-publish / sensitive local artifacts (present, ignored, untouched)

| Path | Size (bytes) | Risk | Required handling |
|---|---:|---|---|
| `backend/.env` | 300 | Local secrets/config | Keep ignored; never commit/print. |
| `frontend/.env.local` | 128 | Points to existing public API / local config | Keep ignored; never commit/print. |
| `mobile/.env` | 45 | Local API config | Keep ignored; never commit/print. |
| `mobile/android/keystore.properties` | 161 | Android signing material reference | Keep ignored; vault/owner-controlled; never print/rotate/delete. |
| `mobile/releases/Retail-Cash-Supplies-v1.0.0-phase5.apk` | 29,815,299 | Existing production-URL signed artifact | Keep untouched; not a staging artifact. |
| `mongodb_data/storage.bson` | 114 | Local DB data | Keep ignored/excluded. |
| `mobile/.expo-export-check/` (47 files, untracked) | generated | Staging export artifact | Exclude from publication; can be regenerated. |

Additional ignored build/dependency dirs: `backend/dist/`, `frontend/.next/`, `frontend/.test-build/`, `mobile/.test-build/`, `mobile/.expo/`, `mobile/android/`, `mobile/node_modules/` (warning-prone long-path entries from nested `react-native` package).

## 3. Risk assessment

| ID | Risk | Severity | Likelihood | Evidence | Impact | Mitigation / owner action |
|---|---|---|---|---|---|---|
| R1 | Dirty worktree published without scope selection | High | High | 165 porcelain entries, 0 staged | Unreviewed/internal/sensitive files leak or break release | P0-1 owner/supervisor release-scope decision; commit only approved files. |
| R2 | Secret/signing material exposure | Critical | Medium if rushed | ignored `.env*`, `keystore.properties`, APK present; tracked scan clean (1 placeholder) | Credential compromise, unauthorized signing | Keep ignored; dashboard-only secrets; no chat/env printing; vault decision (P0-3). |
| R3 | Auth model residual risk (long-lived JWT, body token, localStorage, no CSRF/refresh rotation) | High | Medium | `authController.ts:75-83,139`, `frontend/lib/api.ts:26-43`, `frontend/context/AuthContext.tsx`, `mobile/context/AuthContext.tsx` | Token theft/replay/session revocation gaps | Approve/implement D1–D4 before real external accounts (P1-1); interim synthetic-only staging. |
| R4 | Admin-role staleness previously fixed but full session migration still absent | Medium | Medium | Phase 8O live DB role fix in `authMiddleware.ts`; no session records | Incomplete revocation model beyond tokenVersion | Accept interim fix; schedule D1–D4. |
| R5 | Staging/prod target confusion | High | Medium | Render/Vercel/Atlas not provisioned; frontend `.env.local` points at existing public API (ignored) | Production data/config contamination | Use separate staging resources/DB name (`assertStagingDatabaseTarget`), explicit envs, D13 approval. |
| R6 | Production index drift | Medium | High on prod deploy | `db.ts:22-24` autoIndex off in production; 9 new indexes added in models | Slow queries/missing performance expectations | D5 runbook, staging-first index verification. |
| R7 | Backup/DR false confidence | High | Medium | `databaseBackup.ts` loopback/`*test` only; local rehearsal 11/0 but not Atlas DR | Data loss/unrecoverable production incident | D8 Atlas backup/PITR/restore drill before production data. |
| R8 | Rate-limit/proxy misconfiguration | Medium | Medium | in-memory limiter; `TRUST_PROXY_HOPS=0` default | Bypass under multi-instance or wrong client IP attribution | D6; verify Render proxy hops on staging before setting `1`. |
| R9 | Mobile release/signing/device uncertainty | Medium | High | no physical device QA; guarded `<SET_STAGING_API_HOST>`; signing guard not execution-tested on Gradle build | Broken staging QA, bad release artifact | P3-4 with real device and approved staging host; do not touch production APK/signing. |
| R10 | Analytics/Search Console/SSL overclaim | Medium | Medium | GA code inert without ID; robots/sitemap local only; no deployed HTTPS | Compliance/reputation/reporting errors | Keep PARTIAL/BLOCKED until live verification; D12 legal consent. |
| R11 | Legacy/duplicate config confusion | Low-Medium | High | duplicate Tailwind/PostCSS configs, legacy `mobile/src/**`, unused deps, cross-package market import | Wrong build target / maintenance bugs | D9 cleanup PR after scope decision; no deletions now. |
| R12 | Large uncommitted history / no rollback checkpoint | Medium | High | 0 commits since `a9758b1` across 8O+ work | Harder review/rollback | P0-1 split into reviewable commits after owner scope decision. |

## 4. Safe release-scope candidates (for owner review, not a commit instruction)

**Candidate A — Code/config hardening only (smallest risk):** Phase 8O backend/frontend source fixes (`backend/src/{middleware,controllers,models,validators,config,server.ts,scripts/testApi.ts}`, affected `frontend/app/**` and `frontend/components/**`), plus `.env.example`/staging examples and `FINAL_SIR_21_POINT_STATUS.md`. Exclude internal audit reports unless owner wants them public.

**Candidate B — Code + Phase 8P decision package (recommended for supervisor review):** Candidate A plus the 6 Phase 8P reports and selected 8J–8O reports needed for signoff. Still exclude ignored/local/generated files.

**Candidate C — Full worktree snapshot:** not recommended without line-by-line review; includes 165 entries and many historical/internal reports.

**Always excluded:** `backend/.env`, `frontend/.env.local`, `mobile/.env`, `mobile/android/keystore.properties`, `mobile/releases/*`, `mongodb_data/*`, `mobile/.expo-export-check/*`, `backend/dist/`, `frontend/.next/`, `frontend/.test-build/`, `mobile/.test-build/`, `node_modules/`.

## 5. Go/no-go position

- **Go for:** owner/supervisor review of this package and a recorded release-scope decision.
- **Conditional go for:** isolated staging provisioning only after D13 approval, P0-3/P0-4 controls, and explicit interim-auth risk acceptance (synthetic users only) if D1–D4 are deferred.
- **No-go for:** ad hoc publishing, production deploy, real customer data, real provider activation, or any claim of staging/production readiness.

**Final decision:** **B. READY FOR OWNER/SUPERVISOR DECISIONS.**
