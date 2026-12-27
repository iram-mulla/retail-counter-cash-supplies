# External Setup and Approval Required (Phase 8G Verification)

Date: 2026-12-23
Project: Retail Counter & Cash Handling Supplies

This list contains items that cannot be completed safely from local code changes alone, or that require owner credentials, paid services, production access, physical devices, or business/legal decisions.

## Approval / access required before action
- Approval to deploy any staging/production service (Render/Vercel/AWS Amplify/other).
- Approval to connect to or modify any production MongoDB Atlas cluster/database/user/network settings.
- Approval to create/use any paid service, domain, email provider, monitoring tool, or app-store account.
- Approval to publish GitHub branches / open PR / merge / release.
- Real business/legal content approval (company name/address/contacts, GST, terms, privacy policy, support commitments).

## External setup blockers

### 1) Domain, HTTPS, production URLs (not verified)
- Purchase/configure domain (if not already owned).
- Configure DNS for frontend/backend as needed.
- Configure HTTPS/SSL certificates and verify public HTTPS works.
- Set production env vars: `CLIENT_URL`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL`.
- Verify CORS origin allowlist matches real domains.

### 2) Deployment / hosting
- Create/verify Vercel project for `frontend` (or approved host) with correct root/build/env settings.
- Create/verify backend host with secrets and health check (`/api/health/ready`).
- Configure staging environment separate from production (DB, secrets, URLs, email/image providers disabled or isolated).
- Validate deployed build parity (local code changes are not deployed).

### 3) MongoDB Atlas production safety
- Confirm production cluster tier, backup/PITR capability, retention, and restore procedure.
- Review IP allowlist/network access (no public DB exposure; no 0.0.0.0/0 without explicit approval).
- Review DB users/least privilege and secret rotation.
- Apply/index review in production only after backup and explicit approval.

### 4) Email (verification/reset/notifications)
- Choose approved provider (Resend/Brevo/SES/etc.) and create credentials.
- Verify sender/domain (SPF/DKIM/DMARC).
- Set backend env vars (`EMAIL_PROVIDER`, `EMAIL_FROM`, provider API key).
- Run deliverability test with approved test inboxes (not real customers).

### 5) Analytics / Search Console (prep only locally)
- Create GA4 property and provide `NEXT_PUBLIC_GA_MEASUREMENT_ID` (code is env-gated/disabled until set).
- Confirm cookie/privacy/consent requirements.
- Verify domain in Google Search Console/Bing Webmaster Tools and submit sitemap (`/sitemap.xml`).
- Confirm robots/sitemap/canonical use production domain (`NEXT_PUBLIC_SITE_URL`).

### 6) Monitoring / uptime / alerts
- Configure uptime monitor for frontend and backend `/api/health/ready`.
- Configure alert destinations (email/Slack/SMS) and on-call ownership.
- Review hosting logs/metrics/alerts after deployment.

### 7) Mobile release / device QA
- Provide/authorize physical Android device for real install/launch/permission/network testing (no device connected in prior checks).
- Provide staging API URL for debug/staging APK testing (production APK must not be used for staging writes).
- Resolve local Windows RN codegen build-path issue if local debug APK build is required on this machine (or use approved clean short-path workspace/CI).
- Google Play Console listing/signing/review/submission requires owner account and approval.

### 8) Content/compliance/business data
- Replace placeholder contact details, address, business hours, and policy pages with approved real content.
- Confirm GST/legal/commercial claims with owner (GSTIN format validation is not GST verification).
- Provide real vendor/product data and image rights/approvals before production catalogue publication.

## Local-safe status (this pass)
- Implemented/verified locally: feedback submission + admin-protected feedback listing/page, DB-backed admin report stats/trends, env-gated GA4 event hooks (no real ID), sitemap/robots/canonical/noindex prep, health endpoints.
- Tests passed locally on isolated DB: backend build PASS; frontend tests 3/3 PASS; frontend build PASS; feedback smoke PASS (400/201/401/401); backend API suite 113/113 PASS.
- Not completed/verified: live GA4, Search Console verification/indexing, deployed HTTPS/domain, external uptime monitoring, production Atlas backup/PITR, physical device QA, real email delivery.
