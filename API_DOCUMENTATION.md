# REST API SPECIFICATION DOCUMENTATION

## Retail Counter & Cash Handling Supplies API

- **Base URL:** `http://localhost:5000/api`
- **Content-Type:** `application/json`
- **Authentication:** Bearer JWT in `Authorization` header (`Bearer <token>`) or HttpOnly `token` cookie.
- **Role Permissions:** Public, Authenticated Customer, Administrator.

---

## 1. Authentication Endpoints (`/api/auth`)

### 1.1 Register Customer Account
- **Endpoint:** `POST /api/auth/register`
- **Access:** Public (Rate-limited: 20 req / 15 min)
- **Request Body:**
```json
{
  "name": "Sarah Jenkins",
  "email": "buyer@apexretail.demo",
  "password": "CustomerPass123!",
  "companyName": "Apex Retail Stores Ltd",
  "phone": "+1 (555) 234-5678"
}
```
- **Response (201 Created):**
```json
{
  "success": true,
  "message": "Registration successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "672589...",
    "name": "Sarah Jenkins",
    "email": "buyer@apexretail.demo",
    "role": "customer",
    "companyName": "Apex Retail Stores Ltd",
    "phone": "+1 (555) 234-5678"
  }
}
```

### 1.2 User Login
- **Endpoint:** `POST /api/auth/login`
- **Access:** Public (Rate-limited)
- **Request Body:**
```json
{
  "email": "admin@retailcashsupplies.demo",
  "password": "AdminPass123!"
}
```
- **Response (200 OK):**
```json
{
  "success": true,
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "672589a1...",
    "name": "System Administrator",
    "email": "admin@retailcashsupplies.demo",
    "role": "admin"
  }
}
```

### 1.3 User Logout
- **Endpoint:** `POST /api/auth/logout`
- **Access:** Public / Authenticated
- **Response (200 OK):**
```json
{
  "success": true,
  "message": "Logged out successfully."
}
```

### 1.4 Get Current User Profile
- **Endpoint:** `GET /api/auth/me`
- **Access:** Authenticated (Customer or Admin)
- **Response (200 OK):**
```json
{
  "success": true,
  "user": {
    "id": "672589...",
    "name": "Sarah Jenkins",
    "email": "buyer@apexretail.demo",
    "role": "customer",
    "companyName": "Apex Retail Stores Ltd"
  }
}
```

---

## 2. Category Endpoints (`/api/categories`)

### 2.1 Get All Categories
- **Endpoint:** `GET /api/categories`
- **Access:** Public
- **Query Parameters:**
  - `includeInactive`: boolean (optional, default `false`)
- **Response (200 OK):**
```json
{
  "success": true,
  "count": 4,
  "categories": [
    {
      "_id": "672589c1...",
      "name": "Counterfeit Note Detector Pens",
      "slug": "counterfeit-detector-pens",
      "description": "Chemical and UV verification pens...",
      "icon": "ShieldCheck",
      "imageUrl": "https://images.unsplash.com/...",
      "displayOrder": 1,
      "isActive": true,
      "productCount": 3
    }
  ]
}
```

### 2.2 Get Category by ID or Slug
- **Endpoint:** `GET /api/categories/:idOrSlug`
- **Access:** Public
- **Response (200 OK):**
```json
{
  "success": true,
  "category": {
    "_id": "672589c1...",
    "name": "Money-Counting Elastic Bands",
    "slug": "money-counting-bands",
    "description": "High-resilience natural and synthetic rubber bands...",
    "productCount": 3
  }
}
```

### 2.3 Create Category
- **Endpoint:** `POST /api/categories`
- **Access:** Administrator Only
- **Request Body:**
```json
{
  "name": "Cash Drop Safes & Enclosures",
  "description": "Countertop under-desk drop safes with dual-key locks",
  "displayOrder": 5,
  "isActive": true
}
```
- **Response (201 Created)**

### 2.4 Update Category
- **Endpoint:** `PUT /api/categories/:id`
- **Access:** Administrator Only
- **Response (200 OK)**

### 2.5 Delete Category
- **Endpoint:** `DELETE /api/categories/:id`
- **Access:** Administrator Only
- **Response (200 OK)** (Prevents deletion if products are assigned)

---

## 3. Product Endpoints (`/api/products`)

### 3.1 List Products (Search & Filter)
- **Endpoint:** `GET /api/products`
- **Access:** Public
- **Query Parameters:**
  - `search`: string (matches name, description, brand, SKU)
  - `category`: string (category ID or slug)
  - `brand`: string (single or comma-separated)
  - `minPrice`: number
  - `maxPrice`: number
  - `stockStatus`: string (`in_stock`, `low_stock`, `made_to_order`, `out_of_stock`)
  - `isFeatured`: boolean
  - `sortBy`: string (`price-asc`, `price-desc`, `name-asc`, `featured`, `newest`)
  - `page`: number (default: 1)
  - `limit`: number (default: 12)
- **Response (200 OK):**
```json
{
  "success": true,
  "products": [
    {
      "_id": "672589d1...",
      "name": "QuickCheck Dual-Spectrum Counterfeit Detector Pen",
      "slug": "quickcheck-dual-spectrum-detector-pen",
      "brand": "QuickCheck",
      "sku": "QCK-PEN-01",
      "price": 14.50,
      "currency": "USD",
      "packQuantity": "Pack of 5 Pens",
      "minOrderQuantity": 2,
      "stockStatus": "in_stock",
      "specifications": {
        "Detection Method": "Chemical Reagent + UV LED (365nm)",
        "Substrate Compatibility": "Cotton-linen fiber paper currency"
      }
    }
  ],
  "total": 12,
  "page": 1,
  "totalPages": 1,
  "limit": 12
}
```

### 3.2 Get Distinct Product Brands
- **Endpoint:** `GET /api/products/meta/brands`
- **Access:** Public
- **Response (200 OK):**
```json
{
  "success": true,
  "brands": ["BankSecure", "CashWrap", "CounterRecord", "QuickCheck", "SafeCount", "SafeLocker", "SecureDrop", "SwiftReceipt", "TellerPro", "UltraMark", "VaultGuard"]
}
```

### 3.3 Get Single Product by Slug or ID
- **Endpoint:** `GET /api/products/:idOrSlug`
- **Access:** Public
- **Response (200 OK)**

### 3.4 Create Product
- **Endpoint:** `POST /api/products`
- **Access:** Administrator Only
- **Request Body:**
```json
{
  "name": "VaultGuard Level-4 Void Deposit Bags",
  "category": "672589c1...",
  "brand": "VaultGuard",
  "sku": "VGD-BAG-0912",
  "shortDescription": "High-security tamper-evident bank drop bags",
  "description": "Engineered for cash-in-transit...",
  "price": 42.50,
  "packQuantity": "Box of 100 Bags",
  "minOrderQuantity": 1,
  "stockStatus": "in_stock",
  "specifications": {
    "Dimensions": "9\" x 12\"",
    "Tamper Mechanism": "High-Tack VOID Tape"
  }
}
```
- **Response (201 Created)**

### 3.5 Update Product
- **Endpoint:** `PUT /api/products/:id`
- **Access:** Administrator Only
- **Response (200 OK)**

### 3.6 Delete Product
- **Endpoint:** `DELETE /api/products/:id`
- **Access:** Administrator Only
- **Response (200 OK)**

---

## 4. Enquiry Endpoints (`/api/enquiries`)

### 4.1 Submit Customer Enquiry
- **Endpoint:** `POST /api/enquiries`
- **Access:** Public (Rate-limited: 15 req / 15 min)
- **Request Body:**
```json
{
  "customerName": "Sarah Jenkins",
  "businessName": "Apex Retail Stores Ltd",
  "email": "buyer@apexretail.demo",
  "phone": "+1 (555) 234-5678",
  "productId": "672589d1...",
  "productName": "QuickCheck Dual-Spectrum Counterfeit Detector Pen",
  "requiredQuantity": 25,
  "message": "Need bulk pricing for 14 regional store locations."
}
```
- **Response (201 Created):**
```json
{
  "success": true,
  "message": "Your product enquiry has been received. Our B2B commercial desk will contact you within 1 business day.",
  "enquiry": {
    "id": "672589e1...",
    "customerName": "Sarah Jenkins",
    "businessName": "Apex Retail Stores Ltd",
    "productName": "QuickCheck Dual-Spectrum Counterfeit Detector Pen",
    "requiredQuantity": 25,
    "status": "pending",
    "createdAt": "2026-11-01T18:30:00.000Z"
  }
}
```

### 4.2 List Enquiries
- **Endpoint:** `GET /api/enquiries`
- **Access:** Administrator Only
- **Query Parameters:**
  - `status`: string (`pending`, `reviewed`, `quoted`, `resolved`, `cancelled`)
  - `search`: string
  - `page`: number
  - `limit`: number
- **Response (200 OK)**

### 4.3 Update Enquiry Status
- **Endpoint:** `PATCH /api/enquiries/:id/status`
- **Access:** Administrator Only
- **Request Body:**
```json
{
  "status": "quoted",
  "adminNotes": "Issued wholesale tier quotation at $12.50/unit for 25 units."
}
```
- **Response (200 OK)**

---

## 5. Admin Dashboard Endpoints (`/api/admin`)

### 5.1 Overview Stats & KPIs
- **Endpoint:** `GET /api/admin/stats`
- **Access:** Administrator Only
- **Response (200 OK):**
```json
{
  "success": true,
  "stats": {
    "totalProducts": 12,
    "totalCategories": 4,
    "totalEnquiries": 3,
    "pendingEnquiries": 2,
    "stockStatus": {
      "in_stock": 9,
      "low_stock": 2,
      "made_to_order": 1,
      "out_of_stock": 0
    },
    "recentEnquiries": [...]
  }
}
```

---

## 6. Centralized Error Responses

All endpoints adhere to a standardized error structure:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "email",
      "message": "Please enter a valid email address"
    }
  ]
}
```
