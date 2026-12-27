# Phase 8N Release Scope Manifest

Date: 2026-12-25
Branch: `continue/mobile-phases-2-7` @ `a9758b1` (unchanged)
Source: `C:\Users\IRAM\AppData\Local\Temp\opencode\phase8n-initial-status.txt` (git status --porcelain=v1, captured before Phase 8N edits)

## Summary
- Total non-ignored changed paths: 147 (74 unstaged modified tracked, 0 unstaged deleted, 0 staged, 73 untracked non-ignored).
- This manifest classifies every changed path. No files were staged/committed/moved/deleted.
- "Future application release" means candidate for owner-reviewed application release scope (after review); it does NOT mean approved/published.

## Manifest
| Path | Git | Classification | Future app release? | Docs-only? | Must remain local? | Reason |
|---|---|---|---|---|---|---|
| `.gitignore` | `M` | Repo config | Yes (review scope) | No | No | Ignore rules affect safety; review before publish. |
| `DEPLOYMENT_GUIDE.md` | `M` | Documentation | Optional | Yes | No | Project documentation; not runtime code. |
| `README.md` | `M` | Documentation | Optional | Yes | No | Project documentation; not runtime code. |
| `backend/.env.example` | `M` | Environment example | Yes | No | No | Placeholder local env template; no secrets. |
| `backend/package-lock.json` | `M` | Backend build/config | Yes (review scope) | No | No | Backend manifest/lock change; review dependency diff before release. |
| `backend/package.json` | `M` | Backend build/config | Yes (review scope) | No | No | Backend manifest/lock change; review dependency diff before release. |
| `backend/src/config/db.ts` | `M` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/config/env.ts` | `M` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/controllers/adminController.ts` | `M` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/controllers/authController.ts` | `M` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/controllers/categoryController.ts` | `M` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/controllers/enquiryController.ts` | `M` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/controllers/productController.ts` | `M` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/middleware/authMiddleware.ts` | `M` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/middleware/errorMiddleware.ts` | `M` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/middleware/rateLimiter.ts` | `M` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/middleware/validate.ts` | `M` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/models/Product.ts` | `M` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/models/User.ts` | `M` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/routes/adminRoutes.ts` | `M` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/routes/authRoutes.ts` | `M` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/routes/categoryRoutes.ts` | `M` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/routes/productRoutes.ts` | `M` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/scripts/seed.ts` | `M` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/scripts/testApi.ts` | `M` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/server.ts` | `M` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/utils/jwt.ts` | `M` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/validators/authValidator.ts` | `M` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/validators/categoryValidator.ts` | `M` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/validators/productValidator.ts` | `M` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `documentation/ANDROID_RELEASE_GUIDE.md` | `M` | Documentation | Optional | Yes | No | Operational/reference doc; not runtime code. |
| `documentation/BACKEND_API_CHANGES.md` | `M` | Documentation | Optional | Yes | No | Operational/reference doc; not runtime code. |
| `documentation/DEVELOPMENT_PROGRESS.md` | `M` | Documentation | Optional | Yes | No | Operational/reference doc; not runtime code. |
| `documentation/MOBILE_APP_GUIDE.md` | `M` | Documentation | Optional | Yes | No | Operational/reference doc; not runtime code. |
| `documentation/RELEASE_READINESS.md` | `M` | Documentation | Optional | Yes | No | Operational/reference doc; not runtime code. |
| `documentation/TESTING_AND_QA.md` | `M` | Documentation | Optional | Yes | No | Operational/reference doc; not runtime code. |
| `frontend/.env.example` | `M` | Environment example | Yes | No | No | Placeholder local env template; no secrets. |
| `frontend/app/admin/categories/page.tsx` | `M` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/app/admin/page.tsx` | `M` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/app/admin/products/page.tsx` | `M` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/app/compare/page.tsx` | `M` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/app/enquiry/page.tsx` | `M` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/app/layout.tsx` | `M` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/app/login/page.tsx` | `M` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/app/products/[slug]/page.tsx` | `M` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/app/register/page.tsx` | `M` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/components/enquiry/EnquiryForm.tsx` | `M` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/components/layout/AdminSidebar.tsx` | `M` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/components/products/CompareFloatingBar.tsx` | `M` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/components/products/ProductCard.tsx` | `M` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/context/AuthContext.tsx` | `M` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/lib/api.ts` | `M` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/next-env.d.ts` | `M` | Frontend generated/type config | Yes (generated; review) | No | No | Next.js generated env type file; review before publish. |
| `frontend/package-lock.json` | `M` | Frontend build/config | Yes (review scope) | No | No | Frontend manifest/lock change; review dependency diff. |
| `frontend/package.json` | `M` | Frontend build/config | Yes (review scope) | No | No | Frontend manifest/lock change; review dependency diff. |
| `frontend/tsconfig.json` | `M` | Frontend build/config | Yes (review scope) | No | No | TypeScript build configuration. |
| `frontend/types/index.ts` | `M` | Frontend source/types | Yes (review scope) | No | No | Frontend shared type definitions. |
| `mobile/.gitignore` | `M` | Mobile source/build/config | Yes (review scope) | No | No | Mobile app/config change; review before release. |
| `mobile/app/(tabs)/compare.tsx` | `M` | Mobile source/build/config | Yes (review scope) | No | No | Mobile app/config change; review before release. |
| `mobile/app/(tabs)/profile.tsx` | `M` | Mobile source/build/config | Yes (review scope) | No | No | Mobile app/config change; review before release. |
| `mobile/app/auth/_layout.tsx` | `M` | Mobile source/build/config | Yes (review scope) | No | No | Mobile app/config change; review before release. |
| `mobile/app/auth/login.tsx` | `M` | Mobile source/build/config | Yes (review scope) | No | No | Mobile app/config change; review before release. |
| `mobile/app/auth/register.tsx` | `M` | Mobile source/build/config | Yes (review scope) | No | No | Mobile app/config change; review before release. |
| `mobile/app/products/[slug].tsx` | `M` | Mobile source/build/config | Yes (review scope) | No | No | Mobile app/config change; review before release. |
| `mobile/components/products/ProductCard.tsx` | `M` | Mobile source/build/config | Yes (review scope) | No | No | Mobile app/config change; review before release. |
| `mobile/context/AuthContext.tsx` | `M` | Mobile source/build/config | Yes (review scope) | No | No | Mobile app/config change; review before release. |
| `mobile/eas.json` | `M` | Mobile source/build/config | Yes (review scope) | No | No | Mobile app/config change; review before release. |
| `mobile/package-lock.json` | `M` | Mobile build/config | Yes (review scope) | No | No | Mobile manifest/lock change; review dependency diff. |
| `mobile/package.json` | `M` | Mobile build/config | Yes (review scope) | No | No | Mobile manifest/lock change; review dependency diff. |
| `mobile/services/api/client.ts` | `M` | Mobile source/build/config | Yes (review scope) | No | No | Mobile app/config change; review before release. |
| `mobile/services/auth/authService.ts` | `M` | Mobile source/build/config | Yes (review scope) | No | No | Mobile app/config change; review before release. |
| `mobile/src/types.ts` | `M` | Mobile source/types | Yes (review scope) | No | No | Mobile shared type definitions. |
| `mobile/tests/unit.test.ts` | `M` | Mobile tests/docs | Yes (review scope) | No | No | Mobile tests/QA checklist; include with related code. |
| `mobile/types/index.ts` | `M` | Mobile source/types | Yes (review scope) | No | No | Mobile shared type definitions. |
| `ANDROID_DEVICE_TEST_REPORT.md` | `??` | Phase/status report | No (audit artifact) | Yes | No | Historical QA/report artifact; exclude from runtime release. |
| `ANDROID_TESTING_READINESS_REPORT.md` | `??` | Phase/status report | No (audit artifact) | Yes | No | Historical QA/report artifact; exclude from runtime release. |
| `AWS_AMPLIFY_READINESS_REPORT.md` | `??` | Phase/status report | No (audit artifact) | Yes | No | Historical deployment/readiness report; exclude from runtime release. |
| `EXTERNAL_SETUP_AND_APPROVAL_REQUIRED.md` | `??` | Phase/status report | No (audit artifact) | Yes | No | Owner/setup checklist report; exclude from runtime release. |
| `FINAL_PROJECT_COMPLETION_AUDIT.md` | `??` | Phase/status report | No (audit artifact) | Yes | No | Audit report; exclude from runtime release. |
| `FINAL_SIR_21_POINT_STATUS.md` | `??` | Phase/status report | Optional (separate) | Yes | No | Status report; useful audit trail but separate from app runtime release. |
| `MOBILE_SECURITY_AUDIT_REPORT.md` | `??` | Phase/status report | No (audit artifact) | Yes | No | Security audit report; exclude from runtime release. |
| `PHASE_8C_IMPLEMENTATION_REPORT.md` | `??` | Phase report | No (audit artifact) | Yes | No | Historical phase report; keep separate from application release commit unless owner requests. |
| `PHASE_8E_IMPLEMENTATION_REPORT.md` | `??` | Phase report | No (audit artifact) | Yes | No | Historical phase report; keep separate from application release commit unless owner requests. |
| `PHASE_8H_END_TO_END_QA_REPORT.md` | `??` | Phase report | No (audit artifact) | Yes | No | Historical phase report; keep separate from application release commit unless owner requests. |
| `PHASE_8H_IMPLEMENTATION_REPORT.md` | `??` | Phase report | No (audit artifact) | Yes | No | Historical phase report; keep separate from application release commit unless owner requests. |
| `PHASE_8I_ANDROID_BUILD_REPORT.md` | `??` | Phase report | No (audit artifact) | Yes | No | Historical phase report; keep separate from application release commit unless owner requests. |
| `PHASE_8I_BROWSER_QA_REPORT.md` | `??` | Phase report | No (audit artifact) | Yes | No | Historical phase report; keep separate from application release commit unless owner requests. |
| `PHASE_8I_IMPLEMENTATION_REPORT.md` | `??` | Phase report | No (audit artifact) | Yes | No | Historical phase report; keep separate from application release commit unless owner requests. |
| `PHASE_8J_FINAL_RELEASE_READINESS_REPORT.md` | `??` | Phase report | No (audit artifact) | Yes | No | Historical phase report; keep separate from application release commit unless owner requests. |
| `PHASE_8J_SECURITY_AND_CONFIGURATION_AUDIT.md` | `??` | Phase report | No (audit artifact) | Yes | No | Historical phase report; keep separate from application release commit unless owner requests. |
| `PHASE_8J_STAGING_HANDOVER_GUIDE.md` | `??` | Phase report | No (audit artifact) | Yes | No | Historical phase report; keep separate from application release commit unless owner requests. |
| `PHASE_8K_AUTHENTICATION_AND_API_AUDIT.md` | `??` | Phase report | No (audit artifact) | Yes | No | Historical phase report; keep separate from application release commit unless owner requests. |
| `PHASE_8K_SECURITY_IMPLEMENTATION_REPORT.md` | `??` | Phase report | No (audit artifact) | Yes | No | Historical phase report; keep separate from application release commit unless owner requests. |
| `PHASE_8K_STAGING_CONFIGURATION_REPORT.md` | `??` | Phase report | No (audit artifact) | Yes | No | Historical phase report; keep separate from application release commit unless owner requests. |
| `PHASE_8L_AUTHENTICATION_MIGRATION_PROPOSAL.md` | `??` | Phase report | No (audit artifact) | Yes | No | Historical phase report; keep separate from application release commit unless owner requests. |
| `PHASE_8L_FINAL_REGRESSION_REPORT.md` | `??` | Phase report | No (audit artifact) | Yes | No | Historical phase report; keep separate from application release commit unless owner requests. |
| `PHASE_8L_RELEASE_BLOCKERS_AND_OWNER_ACTIONS.md` | `??` | Phase report | No (audit artifact) | Yes | No | Historical phase report; keep separate from application release commit unless owner requests. |
| `PHASE_8L_STAGING_DEPLOYMENT_CHECKLIST.md` | `??` | Phase report | No (audit artifact) | Yes | No | Historical phase report; keep separate from application release commit unless owner requests. |
| `PHASE_8M_CONFIGURATION_CONSISTENCY_REPORT.md` | `??` | Phase report (8M/8N) | No (audit artifact) | Yes | No | Phase audit/report artifact created for owner review; keep separate from application release commit unless owner requests. |
| `PHASE_8M_OWNER_DECISIONS_AND_APPROVALS.md` | `??` | Phase report (8M/8N) | No (audit artifact) | Yes | No | Phase audit/report artifact created for owner review; keep separate from application release commit unless owner requests. |
| `PHASE_8M_REPOSITORY_RELEASE_AUDIT.md` | `??` | Phase report (8M/8N) | No (audit artifact) | Yes | No | Phase audit/report artifact created for owner review; keep separate from application release commit unless owner requests. |
| `PHASE_8M_STAGING_RELEASE_CANDIDATE_CHECKLIST.md` | `??` | Phase report (8M/8N) | No (audit artifact) | Yes | No | Phase audit/report artifact created for owner review; keep separate from application release commit unless owner requests. |
| `SIR_21_POINT_REQUIREMENT_AUDIT.md` | `??` | Phase/status report | No (audit artifact) | Yes | No | Requirements audit report; exclude from runtime release. |
| `SIR_CHECKLIST_IMPLEMENTATION_REPORT.md` | `??` | Phase/status report | No (audit artifact) | Yes | No | Implementation report; exclude from runtime release. |
| `WEB_ADMIN_MANUAL_QA_REPORT.md` | `??` | Phase/status report | No (audit artifact) | Yes | No | Manual QA report; exclude from runtime release. |
| `ZERO_BUDGET_DEPLOYMENT_PLAN.md` | `??` | Phase/status report | No (audit artifact) | Yes | No | Planning/deployment report; exclude from runtime release. |
| `backend/.env.staging.example` | `??` | Environment example | Yes | No | No | Placeholder staging template; no secrets. |
| `backend/src/controllers/adminProductController.ts` | `??` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/controllers/feedbackController.ts` | `??` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/middleware/adminQueryAuth.ts` | `??` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/middleware/fileUpload.ts` | `??` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/models/EmailActionToken.ts` | `??` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/models/Feedback.ts` | `??` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/routes/feedbackRoutes.ts` | `??` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/scripts/databaseBackup.ts` | `??` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/scripts/migrateLegacyProductPrices.ts` | `??` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/scripts/testDatabaseBackup.ts` | `??` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/services/` | `??` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/utils/queryParams.ts` | `??` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `backend/src/validators/feedbackValidator.ts` | `??` | Backend source | Yes (review scope) | No | No | Backend runtime/test/script source change; include only in reviewed release scope. |
| `documentation/DATABASE_BACKUP_RECOVERY.md` | `??` | Documentation | Optional | Yes | No | Operational/reference doc; not runtime code. |
| `documentation/PROJECT_ACCEPTANCE_CHECKLIST.md` | `??` | Documentation | Optional | Yes | No | Operational/reference doc; not runtime code. |
| `documentation/PROVIDER_INTEGRATION.md` | `??` | Documentation | Optional | Yes | No | Operational/reference doc; not runtime code. |
| `documentation/STAGING_ENVIRONMENT.md` | `??` | Documentation | Optional | Yes | No | Operational/reference doc; not runtime code. |
| `frontend/.env.staging.example` | `??` | Environment example | Yes | No | No | Placeholder staging template; no secrets. |
| `frontend/app/admin/feedback/` | `??` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/app/api/` | `??` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/app/forgot-password/` | `??` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/app/reset-password/` | `??` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/app/robots.ts` | `??` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/app/sitemap.ts` | `??` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/app/verify-email/` | `??` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/components/analytics/` | `??` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/components/auth/` | `??` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/components/feedback/` | `??` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/lib/adminProducts.ts` | `??` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/lib/adminSession.ts` | `??` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/lib/analytics.ts` | `??` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/middleware.ts` | `??` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/next.config.mjs` | `??` | Frontend source/config | Yes (review scope) | No | No | Frontend runtime/config change; review before release. |
| `frontend/tests/` | `??` | Frontend tests | Yes (review scope) | No | No | Test coverage for frontend behavior; include with related code. |
| `mobile/.env.staging.example` | `??` | Environment example | Yes | No | No | Placeholder staging template; no secrets. |
| `mobile/.expo-export-check/` | `??` | Generated files (Expo export check; 47 files) | No (generated) | No | Yes (local generated) | Untracked generated Android export check artifact; must be excluded from release commit and gitignored/cleaned only with owner approval. |
| `mobile/app.config.ts` | `??` | Mobile source/build/config | Yes (review scope) | No | No | Mobile app/config change; review before release. |
| `mobile/app/auth/forgot-password.tsx` | `??` | Mobile source/build/config | Yes (review scope) | No | No | Mobile app/config change; review before release. |
| `mobile/app/auth/reset-password.tsx` | `??` | Mobile source/build/config | Yes (review scope) | No | No | Mobile app/config change; review before release. |
| `mobile/app/auth/verify-email.tsx` | `??` | Mobile source/build/config | Yes (review scope) | No | No | Mobile app/config change; review before release. |

## Release-scope recommendation (owner decision required)
- **Candidate application scope (reviewed):** backend/frontend/mobile source+config+tests+env examples+README/DEPLOYMENT/DATABASE/PROJECT_RUN_GUIDE/DOCUMENTATION_INDEX updates that belong to the implemented product behavior.
- **Separate audit-doc scope:** `PHASE_*` reports and `FINAL_SIR_21_POINT_STATUS.md` (include only if owner wants audit trail in same commit/PR).
- **Must remain local / excluded:** ignored `.env` files, `mobile/android/keystore.properties`, `mobile/releases/*.apk`, `mongodb_data/`, `backend/dist/`, `frontend/.next/`, `frontend/.test-build/`, `mobile/.expo/`, `mobile/.test-build/`, `mobile/.expo-export-check/`, `node_modules/`.
- **No staging/deploy artifact in scope:** no workflow files, no external provisioning manifests, no secrets.
- **Phase 8N additions (not in the 147-row initial snapshot):** `PHASE_8N_GIT_STATE_AND_COUNT_RECONCILIATION.md` plus the six Phase 8N deliverables listed in `FINAL_SIR_21_POINT_STATUS.md` are all *audit artifacts / do not include in application runtime release* (7 untracked report files, local only until owner directs otherwise). The 147 paths above (which already include the four `PHASE_8M_*.md` reports) plus these 7 Phase 8N reports represent the full current uncommitted local state (154 status entries / 130 individual untracked files); no file was staged, committed, or deleted to make counts align.
