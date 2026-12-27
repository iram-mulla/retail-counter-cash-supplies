# Email and Product Image Provider Integration

Last updated: 2026-12-22

No external provider account was created, configured, or contacted during Phase 6. Provider
adapters are opt-in and were tested with local mocked responses only.

## Transactional email

The backend supports `EMAIL_PROVIDER=mock`, `resend`, `brevo`, or `disabled`.

- `mock` is the development/test default. It writes the message to the local preview outbox and
  is explicitly unavailable in production.
- `resend` and `brevo` require a sender address and their server-side API key. The backend makes
  HTTPS requests with a 10-second timeout, sends plain-text email, uses Resend idempotency keys,
  and does not include provider response bodies or credentials in errors.
- `disabled` is the production default. Verification and password-recovery endpoints report that
  delivery is unavailable until an owner-approved provider is configured.
- The signed, expiring, single-use action token is still stored only as a hash. A failed
  provider request invalidates the newly created token.

### Provider comparison

| Provider | Published free transactional allowance | Strengths | Limitations and setup |
|---|---|---|---|
| Resend | 3,000 emails/month, limited to 100/day | Transactional-email-focused API, simple server integration, request idempotency, domain authentication, API-key permissions, MFA, SOC 2 Type II and GDPR features | Verify a sending domain and sender; configure provider-issued SPF/DKIM records and a DMARC policy. The 100/day cap may be too low during a high-volume burst. |
| Brevo | Free plan; its help page lists up to 300 emails/day | Higher published daily allowance and a broader email platform; free plan advertised without a credit card | Free-plan branding/features and account-specific sending controls may apply. Verify the current quota, sender/domain requirements, and account eligibility before relying on it. |

**Recommendation: Resend** for this application's initial transactional use. Its API is purpose-built
for verification and recovery messages, and its idempotency support is implemented. Its lower
daily cap is the main trade-off; choose Brevo instead if the verified current account quota better
matches expected bursts. This is a technical recommendation, not provider activation or account
approval.

### Production configuration owner must supply

1. A verified sender domain and chosen `EMAIL_FROM` address (for example, a no-reply address on
   the company's domain).
2. The DNS records shown in the chosen provider dashboard: SPF and DKIM, plus an aligned DMARC
   policy. Do not copy generic records; provider dashboards issue account-specific values.
3. A restricted API key stored only as a backend secret (`RESEND_API_KEY` or `BREVO_API_KEY`).
4. The explicit `EMAIL_PROVIDER` selection and the production sender address in the backend's
   secret/environment settings.
5. Confirmation that reset/verification links use the correct staging or production `CLIENT_URL`.

Do not put provider keys in frontend or mobile configuration. Never send credentials in chat.

## Product image storage

The backend supports `PRODUCT_IMAGE_PROVIDER=local`, `cloudinary`, or `disabled`.

- `local` is the development/test default. Production local disk storage is not enabled.
- `cloudinary` uses a backend-generated SHA-256 signature and uploads the file server-to-server only after
  the existing administrator authorization, rate limit, 5 MB cap, JPEG/PNG/WebP signature check,
  and generated public ID.
- The API accepts only a Cloudinary HTTPS delivery URL from the configured cloud account. The
  frontend/mobile clients receive the URL, and the URL is persisted in the existing MongoDB
  `Product.images` array.
- `disabled` is the production default. Product image upload returns an explicit unavailable
  response until the owner configures an approved storage provider.
- Provider errors do not expose API secrets or upstream response bodies. No delete/overwrite
  operation is introduced by this integration.

### Provider comparison

| Provider | Published free allowance | Strengths | Limitations and setup |
|---|---|---|---|
| Cloudinary | Free forever; 25 monthly credits and 3 users/account | Managed image upload, transformations and CDN delivery; simplest fit for this catalogue and current `images[]` URL model | Credits are shared across storage, transformations and delivery; monitor usage and confirm current terms. Create a cloud account, then store cloud name, API key and API secret only on the backend. |
| Cloudflare R2 | 10 GB-month Standard storage, 1 million Class A and 10 million Class B operations/month; egress is free | S3-compatible object storage and predictable storage/operation pricing; attractive if the catalogue grows or transformations are unnecessary | Requires bucket, scoped credentials, upload implementation, CORS/cache rules and public delivery configuration. Public buckets require explicit enablement; production should use a controlled custom domain rather than `r2.dev`. Usage above the free allowance can incur charges. |

**Recommendation: Cloudinary** for the initial product catalogue because secure uploads and image
delivery are managed with less operational setup. Consider R2 if storage/egress economics or
S3-compatible control become more important and the owner is prepared to configure a custom
delivery domain and access controls.

### Production configuration owner must supply

For the prepared Cloudinary adapter:

- `PRODUCT_IMAGE_PROVIDER=cloudinary`
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- Optionally, `CLOUDINARY_FOLDER`

Keep all Cloudinary values on the backend. The API key/secret must not appear in client bundles.
Do not enable uploads until the account, quota, retention/deletion policy, and public delivery
behavior have been reviewed. Local development continues to use the local disk provider.

R2 is comparison-only and has not been implemented or activated. It would require an owner-created
bucket, an S3-compatible scoped access key, a custom public delivery domain, and approval of any
usage charges.

## Official references

- [Resend pricing](https://resend.com/pricing) · [Send Email API](https://resend.com/docs/api-reference/emails/send-email)
- [Brevo pricing](https://www.brevo.com/pricing/) · [Free-plan limits](https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan)
- [Cloudinary pricing](https://cloudinary.com/pricing) · [Authenticated Upload API](https://cloudinary.com/documentation/upload_images#authenticated_requests)
- [Cloudflare R2 pricing](https://developers.cloudflare.com/r2/pricing/) · [Public bucket guidance](https://developers.cloudflare.com/r2/buckets/public-buckets/)
