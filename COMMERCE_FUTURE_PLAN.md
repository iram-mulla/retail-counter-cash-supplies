# Conditional Commerce and Ordering Future Plan

This document is a design-only implementation plan. It does not represent commerce functionality as delivered.

## Approval gate

Implementation may begin only after the business confirms:

- the target geography and supported currencies;
- whether checkout is available to customers or limited to quotation-based procurement;
- whether guest checkout, customer accounts or both are required;
- payment, shipping and fulfilment providers;
- GST/tax invoice rules and commercial terms;
- cancellation, refund and return policies;
- supplier and inventory ownership;
- cloud image-storage provider;
- production domains and deployment environment.

## Recommended implementation phases

1. **Commerce models**
   - Orders, order items, addresses, payment attempts and fulfilment statuses.
   - Inventory reservations, stock movements and low-stock rules.
   - Tax, shipping and currency-precision fields kept separate from catalogue pricing.

2. **Cart and checkout**
   - Guest and authenticated cart persistence.
   - Quantity validation against minimum order quantities and stock.
   - Address and GST/business billing validation.
   - Order review and server-authoritative price calculation.

3. **Payment integration**
   - Select one approved Indian payment provider.
   - Server-side order creation and signed webhook verification.
   - Idempotent payment callbacks and reconciliation.
   - Refund state management and operational audit logs.

4. **Customer order management**
   - Order history and order detail views.
   - Status timeline and tracking references.
   - Repeat ordering and saved delivery addresses.
   - Email or SMS confirmation through a configured provider.

5. **Admin operations**
   - Order queues, status transitions and fulfilment workflow.
   - Payment and refund reconciliation.
   - Inventory adjustments and stock alerts.
   - Reports for enquiries, quotations and order conversion.

6. **Release hardening**
   - Webhook replay protection and rate limits.
   - Database backups and restore drills.
   - Security testing, HTTPS and secret rotation.
   - Supplier-data approval and production product review.
   - Payment, tax and legal review before launch.

## Explicitly not included

No cart, checkout, payment gateway, order placement, order tracking, refund workflow or inventory reservation is implemented in the current MVP.
