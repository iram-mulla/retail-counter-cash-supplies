# DATABASE SCHEMA DOCUMENTATION

## Retail Counter & Cash Handling Supplies (MongoDB / Mongoose)

This document specifies the MongoDB database architecture, collections, schemas, indexes, and validation rules for the Retail Counter & Cash Handling Supplies B2B platform.

---

## 1. Database Overview

- **Engine:** MongoDB Community Server (v8.2.5)
- **Object Data Modeling (ODM):** Mongoose v8.9+
- **Default Database Name:** `retail_cash_supplies`
- **Default URI:** `mongodb://127.0.0.1:27017/retail_cash_supplies`

### Collections Summary:
1. `users` – Customers and Administrators with role-based access control (RBAC).
2. `categories` – Primary cash handling divisions and navigation groupings.
3. `products` – Physical cash management supplies with dynamic technical attributes.
4. `enquiries` – B2B customer quotation requests and dispatch records.

---

## 2. Collection Schemas

### 2.1. `users` Collection

Stores account credentials and company association. Passwords are automatically hashed with 10 salt rounds before storage.

```typescript
interface IUser {
  _id: ObjectId;
  name: string;             // Contact representative name
  email: string;            // Unique, lowercase, indexed
  password?: string;        // Hashed bcrypt string (hidden by default)
  role: 'customer' | 'admin'; // Authorization tier (default: 'customer')
  companyName?: string;     // B2B trading legal entity
  phone?: string;           // Direct telephone number
  createdAt: Date;          // Auto-generated timestamp
  updatedAt: Date;          // Auto-generated timestamp
}
```

#### Field Specifications:
| Field | Type | Required | Unique | Indexed | Description |
|---|---|---|---|---|---|
| `name` | String | Yes | No | No | Trimmed, max 100 characters |
| `email` | String | Yes | Yes | Yes | Valid email regex pattern, lowercase |
| `password` | String | Yes | No | No | Salted bcrypt hash, minlength 6 |
| `role` | String | Yes | No | Yes | `'customer'` or `'admin'`, default `'customer'` |
| `companyName` | String | No | No | No | B2B store or organization name |
| `phone` | String | No | No | No | Contact phone number |

---

### 2.2. `categories` Collection

Defines the four core cash handling product categories.

```typescript
interface ICategory {
  _id: ObjectId;
  name: string;             // Category title (e.g., 'Counterfeit Note Detector Pens')
  slug: string;             // Unique URL identifier (e.g., 'counterfeit-detector-pens')
  description: string;      // Technical category overview & usage scope
  icon?: string;            // Lucide icon identifier
  imageUrl?: string;        // Display banner image URL
  displayOrder: number;     // Integer ordering for navbar and homepage
  isActive: boolean;        // Visibility status toggle (default: true)
  createdAt: Date;
  updatedAt: Date;
}
```

#### Four Seed Categories:
1. `counterfeit-detector-pens` – Counterfeit Note Detector Pens
2. `money-counting-bands` – Money-Counting Elastic Bands
3. `duplicate-slip-books` – Duplicate Credit Card Slip Books
4. `tamper-evident-deposit-bags` – Numbered Tamper-Evident Cash Bank Deposit Bags

---

### 2.3. `products` Collection

Manages retail supplies. Uses a flexible `specifications` Map to accommodate diverse technical parameters across chemical markers, elastic bands, transaction books, and security bags.

```typescript
interface IProduct {
  _id: ObjectId;
  name: string;             // Product commercial title
  slug: string;             // Unique URL slug
  category: ObjectId;       // Foreign key ref -> 'Category'
  brand: string;            // Manufacturer brand (e.g. QuickCheck, VaultGuard)
  sku: string;              // Unique inventory stock-keeping unit
  description: string;      // In-depth commercial description
  shortDescription: string; // Compact summary for listings
  images: string[];         // Array of image asset URLs
  price: number;            // Indicative wholesale price (USD)
  currency: string;         // Currency ISO code (default: 'USD')
  packQuantity: string;     // Commercial pack formulation (e.g. 'Box of 100')
  minOrderQuantity: number; // Minimum order pack quantity (default: 1)
  stockStatus: 'in_stock' | 'low_stock' | 'made_to_order' | 'out_of_stock';
  specifications: Record<string, string>; // Dynamic Key-Value parameter matrix
  isFeatured: boolean;      // Homepage showcase flag
  status: 'active' | 'draft' | 'archived'; // Product lifecycle state
  disclaimer?: string;      // Demonstration / chemical compatibility notice
  createdAt: Date;
  updatedAt: Date;
}
```

#### Specialized Dynamic Specifications by Category:
- **Detector Pens:** Detection Method, Substrate Compatibility, Drying Time, Cap Type, Body Material, Shelf Life.
- **Elastic Bands:** Standard Size, Rubber Content, Elongation Limit, Color Coding, Bundle Capacity.
- **Duplicate Books:** Part Count, Paper Weight (GSM), Sets Per Book, Pre-printed Numbering, Binding.
- **Deposit Bags:** Dimensions, Film Thickness (Microns), Tamper Mechanism (VOID Tape), Barcode Serialization, Audit Receipt.

#### Database Indexes:
- Single field index: `category`, `brand`, `stockStatus`, `isFeatured`, `status`.
- Unique indexes: `slug`, `sku`.
- Compound Text Index: `{ name: "text", description: "text", brand: "text", sku: "text" }` supporting high-speed multi-term keyword search.

---

### 2.4. `enquiries` Collection

Captures inbound commercial requests from store managers and cash-in-transit clients.

```typescript
interface IEnquiry {
  _id: ObjectId;
  customerName: string;     // Representative full name
  businessName: string;     // Corporate or store entity
  email: string;            // Valid email address
  phone: string;            // Direct telephone line
  productId?: ObjectId;     // Optional reference ref -> 'Product'
  productName: string;      // Cached product title for standalone audit
  requiredQuantity: number; // Estimated packs / units needed
  message: string;          // In-depth requirements or logistics notes
  status: 'pending' | 'reviewed' | 'quoted' | 'resolved' | 'cancelled';
  adminNotes?: string;      // Internal commercial desk commentary
  createdAt: Date;
  updatedAt: Date;
}
```

---

## 3. Entity-Relationship Architecture

```mermaid
erDiagram
    CATEGORY ||--o{ PRODUCT : contains
    PRODUCT ||--o{ ENQUIRY : targets
    USER ||--o{ ENQUIRY : submits

    CATEGORY {
        ObjectId _id PK
        string name
        string slug UK
        string description
        int displayOrder
        boolean isActive
    }

    PRODUCT {
        ObjectId _id PK
        ObjectId category FK
        string name
        string slug UK
        string sku UK
        string brand
        float price
        string packQuantity
        int minOrderQuantity
        string stockStatus
        map specifications
    }

    ENQUIRY {
        ObjectId _id PK
        ObjectId productId FK
        string customerName
        string businessName
        string email
        string phone
        string productName
        int requiredQuantity
        string message
        string status
        string adminNotes
    }

    USER {
        ObjectId _id PK
        string name
        string email UK
        string password
        string role
        string companyName
        string phone
    }
```
