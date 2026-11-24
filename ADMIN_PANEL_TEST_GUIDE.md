# Admin Panel Test Guide

## Scope status

The admin panel is developed for the approved catalogue/enquiry MVP:

- administrator authentication;
- dashboard statistics;
- product create, edit, search and delete;
- category create, edit and delete;
- enquiry search/filter;
- enquiry status and internal notes updates;
- role protection for administrator APIs.

Cart, checkout, payment, order placement, order tracking and refunds are not part of the current admin panel.

## Production prerequisites

The stakeholder must verify these before browser testing:

1. The Render backend is deployed and healthy.
2. MongoDB Atlas is connected to the backend.
3. Vercel has `NEXT_PUBLIC_API_URL` set to the Render API URL ending in `/api`.
4. Render has `CLIENT_URL` set to the exact Vercel frontend origin.
5. Render has `JWT_SECRET` and `ADMIN_SETUP_SECRET` configured.
6. An administrator account has been provisioned.

Do not put secrets in an email or chat.

## Create the first administrator

The administrator provisioning endpoint is available on the backend:

```text
POST https://<render-service>.onrender.com/api/auth/seed-admin
Content-Type: application/json
```

Example request body:

```json
{
  "name": "Platform Administrator",
  "email": "admin@company.com",
  "password": "Use-a-strong-unique-password",
  "setupSecret": "Use-the-ADMIN_SETUP_SECRET-configured-in-Render"
}
```

Successful response: HTTP `200`.

Provisioning then automatically becomes disabled because a permanent administrator already exists. Public customer registration cannot create an administrator.

## Browser test sequence

Open:

```text
https://<vercel-site>/login
```

Sign in with the provisioned administrator email and password.

After login, open:

```text
https://<vercel-site>/admin
```

### 1. Customer and role protection

- Register or log in as a customer.
- Open `/admin`.
- Confirm it shows “Administrator Access Required”.
- Confirm customer APIs cannot access `/api/admin/stats`.

### 2. Dashboard

Verify:

- total products;
- product categories;
- total enquiries;
- pending enquiries;
- stock breakdown.

Values must match the database records.

### 3. Category operations

Open `/admin/categories` and test:

- search/list categories;
- add a temporary category;
- confirm it appears in the storefront category list;
- edit the category name, description, image URL, display order and active state;
- delete the temporary category.

Do not delete a category that contains active products.

### 4. Product operations

Open `/admin/products` and test:

- search by name, SKU or brand;
- filter by category;
- pagination;
- add a temporary product using a real category;
- enter an INR price, pack quantity, stock status and supplier specifications;
- confirm the product appears in the catalogue;
- open the product detail page;
- edit price, stock and specifications;
- add/remove technical specification rows;
- delete the temporary product.

Keep all test data supplier-verified, and do not represent demonstration prices or specifications as live commercial quotations.

### 5. Enquiry operations

1. Open `/enquiry` as a guest and submit a test enquiry.
2. Sign in as the administrator.
3. Open `/admin/enquiries`.
4. Search by customer, company or product.
5. Filter by status.
6. Open the enquiry.
7. Change the status from pending to reviewed, quoted or resolved.
8. Add internal commercial notes.
9. Save and confirm the status and notes persist after refreshing.

### 6. Logout

- Sign out from the admin area.
- Open `/admin` again.
- Confirm administrator access is blocked.

## API health and direct smoke checks

The backend health endpoint should return HTTP 200:

```text
GET https://<render-service>.onrender.com/api/health
```

Expected fields include:

```json
{
  "status": "ok",
  "database": "connected"
}
```

If it returns `503`, MongoDB is not connected or the deployment configuration is incomplete.

## Acceptance criteria

The admin panel is complete for the approved MVP when:

- only authenticated administrators can access admin APIs;
- public registration creates customer accounts only;
- dashboard counts are accurate;
- category and product CRUD works;
- catalogue and detail pages reflect saved product changes;
- guest/customer enquiries appear in the admin desk;
- enquiry status and notes persist;
- logout prevents further admin access;
- mobile and desktop layouts remain usable.
