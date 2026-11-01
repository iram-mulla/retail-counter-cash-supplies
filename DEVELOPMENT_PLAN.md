# DEVELOPMENT PLAN: Retail Counter & Cash Handling Supplies

## 1. Project Overview & Architecture

**Project Name:** Retail Counter & Cash Handling Supplies  
**Target Domain:** B2B Product Catalogue, Technical Specifications, Comparison, and Inquiry/Ordering Platform  
**Target Milestone:** 45% Completion (Functional, tested, end-to-end integrated foundation)

### Four Core Product Categories:
1. **Counterfeit Note Detector Pens** (UV/Chemical reactive pens, dual-bulb UV verification, fast-drying, portable)
2. **Money-Counting Elastic Bands** (High-elasticity natural rubber bands, standard banking colour coding, multi-denomination bundles)
3. **Duplicate Credit Card Slip Books** (Carbonless NCR paper duplicate/triplicate receipt books, pre-numbered sequence, protective cover)
4. **Numbered Tamper-Evident Cash Bank Deposit Bags** (Self-sealing tamper-indicating void tape, sequential barcoding, high-tensile polyethylene)

### Architecture Pattern:
- **Clean Monorepo with Strict Decoupling:**
  - `frontend/`: Next.js (App Router), React 19/18, TypeScript, Tailwind CSS, Lucide React icons.
  - `backend/`: Node.js, Express.js, TypeScript, RESTful architecture, Mongoose ODM.
  - `database/`: MongoDB (Local Community Server 8.2 / Connection URI configured via `.env`).
  - `docs/`: Technical and design documentation.
- **Client-Server Communication:**
  - REST APIs consumed via Axios/Fetch API client with standard error interceptors and credential-preserving cookies (`credentials: 'include'`).
  - Next.js acts strictly as UI client & static/SSR page renderer; all business logic, database transactions, auth, and validations reside in the Express backend.

---

## 2. Directory & Monorepo Structure

```
Retail Counter & Cash Handling  Supplies/
│
├── frontend/                               # Next.js Frontend Application
│   ├── app/                                # Next.js App Router
│   │   ├── layout.tsx                      # Root layout with AuthProvider & Toast notifications
│   │   ├── page.tsx                        # Professional B2B Homepage
│   │   ├── categories/                     # Category pages
│   │   │   └── [slug]/page.tsx             # Dedicated dynamic category display
│   │   ├── products/                       # Product discovery & listing
│   │   │   ├── page.tsx                    # Search, multi-facet filtering, sorting, pagination
│   │   │   └── [slug]/page.tsx             # Rich technical product specifications & enquiry modal
│   │   ├── compare/                        # Dynamic side-by-side product specification comparison
│   │   │   └── page.tsx
│   │   ├── enquiry/                        # General and product-specific B2B enquiry portal
│   │   │   └── page.tsx
│   │   ├── login/                          # Customer & Admin login
│   │   │   └── page.tsx
│   │   ├── register/                       # B2B Account registration
│   │   │   └── page.tsx
│   │   └── admin/                          # Administrative Dashboard
│   │       ├── layout.tsx                  # Admin sidebar and protected layout
│   │       ├── page.tsx                    # Dashboard overview & stats
│   │       ├── products/                   # Product CRUD management
│   │       ├── categories/                 # Category management
│   │       └── enquiries/                  # Enquiry status tracking and management
│   ├── components/                         # Modular Reusable UI Components
│   │   ├── layout/                         # Header, Navbar, Footer, AdminSidebar
│   │   ├── ui/                             # Buttons, Badges, Modals, Inputs, Cards
│   │   ├── products/                       # ProductCard, SpecTable, FilterSidebar, CompareDrawer
│   │   └── enquiry/                        # EnquiryForm, SuccessNotification
│   ├── context/                            # React Context (AuthContext, CompareContext)
│   ├── lib/                                # API client, utility functions, formatters
│   ├── types/                              # Shared frontend TypeScript interfaces
│   ├── public/                             # Public static assets, brand SVG marks, banners
│   ├── tailwind.config.ts                  # Navy/Dark Blue B2B theme configuration
│   ├── tsconfig.json
│   ├── package.json
│   └── .env.example
│
├── backend/                                # Express.js REST API
│   ├── src/
│   │   ├── config/                         # Database connection, env loader, security constants
│   │   ├── controllers/                    # Request handlers (auth, products, categories, enquiries, stats)
│   │   ├── middleware/                     # JWT auth, role authorization, validation, rate limiting, error handler
│   │   ├── models/                         # Mongoose Models (User, Product, Category, Enquiry)
│   │   ├── routes/                         # Express Routers (/api/auth, /api/products, /api/categories, /api/enquiries)
│   │   ├── services/                       # Business logic services
│   │   ├── validators/                     # Zod input validation schemas
│   │   ├── utils/                          # Token sign/verify, response helpers, slugifiers
│   │   ├── scripts/                        # Database seeder (seed realistic demonstration data)
│   │   └── server.ts                       # Server bootstrap and graceful shutdown
│   ├── tsconfig.json
│   ├── package.json
│   └── .env.example
│
├── docs/                                   # Architecture, API docs, schemas, test logs
├── .gitignore                              # Comprehensive repository ignore
├── DEVELOPMENT_PLAN.md                     # Roadmap and milestone planning
├── README.md                               # Project guide and quickstart
├── API_DOCUMENTATION.md                    # Detailed REST API specifications
├── DATABASE_SCHEMA.md                      # MongoDB data models & schema definitions
├── TESTING_REPORT.md                       # Comprehensive testing outcomes
└── PROGRESS_REPORT.md                      # 45% Milestone Progress Audit
```

---

## 3. Development Milestones & Breakdown

| Milestone | Scope | Weight | Target Deliverables |
|---|---|---|---|
| **M1: Project Setup** | Architecture, repo, packages, tsconfigs, configs, mongo | 5% | Monorepo structure, working TypeScript compiles, Express server boot, Next.js boot, MongoDB connection |
| **M2: UI Foundation** | Global styling, theme, navbar, footer, layout, design system | 6% | Deep navy B2B design system, responsive header, sticky navigation, mega/category menus, footer |
| **M3: Authentication** | User model, JWT, bcrypt, cookies, auth routes, client session | 7% | Register, login, logout, `/api/auth/me`, protected route guards, role-based access (Customer vs Admin) |
| **M4: Backend & Database** | MongoDB schemas, indexes, controllers, services, error handling | 9% | Full CRUD for Products, Categories, Enquiries; Zod validation; robust error middleware; seed script |
| **M5: Customer Product Modules** | Category pages, product catalog, search, filter, detail page | 9% | 4 dedicated category pages, dynamic filter sidebar (brand, price, in-stock), sorting, rich product specs |
| **M6: Admin Product Management** | Admin dashboard, KPI metrics, Product & Category CRUD tables | 5% | Admin overview, real-time metrics, add/edit/delete product modal/form, category manager, stock manager |
| **M7: Product Comparison** | Comparison context, drawer, multi-product side-by-side table | 2% | Add to compare toggle, side-by-side technical specification alignment across similar product types |
| **M8: Customer Enquiry** | B2B inquiry form, validation, DB storage, admin inquiry viewer | 2% | Pre-filled product enquiries, general contact enquiries, status tracking (pending, reviewed, closed) |
| **Total Target** | **Verified working, integrated milestone** | **45%** | **Comprehensive end-to-end tested milestone** |

---

## 4. Database Design (MongoDB / Mongoose)

### 1. `users` Collection
- `_id`: ObjectId
- `name`: String (trimmed, required)
- `email`: String (lowercase, unique, indexed)
- `password`: String (bcrypt hashed with salt rounds 10+)
- `role`: Enum `['customer', 'admin']` (default: `'customer'`)
- `companyName`: String (optional B2B company name)
- `phone`: String (optional)
- `createdAt`, `updatedAt`: Timestamps

### 2. `categories` Collection
- `_id`: ObjectId
- `name`: String (unique, required)
- `slug`: String (unique, indexed)
- `description`: String
- `icon`: String (Lucide icon identifier)
- `imageUrl`: String
- `displayOrder`: Number
- `isActive`: Boolean (default: true)
- `createdAt`, `updatedAt`: Timestamps

### 3. `products` Collection
- `_id`: ObjectId
- `name`: String (required, indexed)
- `slug`: String (unique, indexed)
- `category`: ObjectId (ref: `'Category'`, indexed)
- `brand`: String (indexed)
- `sku`: String (unique, indexed)
- `description`: String
- `shortDescription`: String
- `images`: Array of Strings (image URLs)
- `price`: Number (indicative/illustrative B2B wholesale pricing)
- `currency`: String (default: `'USD'` / `'GBP'`)
- `packQuantity`: String (e.g. `'Pack of 12'`, `'Box of 500'`, `'Bag of 1000'`)
- `minOrderQuantity`: Number (default: 1)
- `stockStatus`: Enum `['in_stock', 'low_stock', 'made_to_order', 'out_of_stock']`
- `specifications`: Map/Object of Key-Value technical attributes:
  - *Detector Pens:* Ink Type, Surface Compatibility, Bulb Type (UV 365nm), Shelf Life, Body Material
  - *Elastic Bands:* Rubber Content (%), Size Gauge, Elasticity Ratio, Packaging Weight, Color Grade
  - *Duplicate Books:* Paper Weight (GSM), Sheets Per Book, Form Layout, Pre-printed Numbering Sequence
  - *Deposit Bags:* Void Tape Type, Film Thickness (Microns), Barcode Standard, Tamper Indication Mechanism
- `isFeatured`: Boolean (default: false)
- `status`: Enum `['active', 'draft', 'archived']` (default: `'active'`)
- `createdAt`, `updatedAt`: Timestamps

### 4. `enquiries` Collection
- `_id`: ObjectId
- `customerName`: String (required)
- `businessName`: String (required)
- `email`: String (required)
- `phone`: String (required)
- `productId`: ObjectId (ref: `'Product'`, optional for general enquiries)
- `productName`: String (cached for direct display)
- `requiredQuantity`: Number (required)
- `targetDate`: Date (optional)
- `message`: String (required)
- `status`: Enum `['pending', 'contacted', 'quoted', 'resolved', 'cancelled']` (default: `'pending'`)
- `adminNotes`: String (optional)
- `createdAt`, `updatedAt`: Timestamps

---

## 5. REST API Structure

### Auth Endpoints (`/api/auth`)
- `POST /api/auth/register` - Create customer account
- `POST /api/auth/login` - Authenticate customer or admin, return JWT & set HTTP-only cookie
- `POST /api/auth/logout` - Clear auth cookie
- `GET /api/auth/me` - Fetch currently authenticated user profile
- `POST /api/auth/seed-admin` - Secure programmatic utility to seed initial administrator if none exists

### Category Endpoints (`/api/categories`)
- `GET /api/categories` - Fetch all active categories
- `GET /api/categories/:idOrSlug` - Fetch category by ID or slug with product counts
- `POST /api/categories` - (Admin only) Create new category
- `PUT /api/categories/:id` - (Admin only) Update category
- `DELETE /api/categories/:id` - (Admin only) Soft-delete or remove category

### Product Endpoints (`/api/products`)
- `GET /api/products` - List products with multi-attribute filtering (category, brand, priceMin, priceMax, inStock, search, sort, pagination)
- `GET /api/products/:idOrSlug` - Get single product detail with category populate
- `POST /api/products` - (Admin only) Create new product with dynamic specifications
- `PUT /api/products/:id` - (Admin only) Update product details & specifications
- `DELETE /api/products/:id` - (Admin only) Delete or archive product
- `GET /api/products/meta/brands` - Fetch distinct product brands

### Enquiry Endpoints (`/api/enquiries`)
- `POST /api/enquiries` - Submit B2B product inquiry or bulk order request
- `GET /api/enquiries` - (Admin only) List inquiries with status filter & pagination
- `GET /api/enquiries/:id` - (Admin only) Get detailed inquiry information
- `PATCH /api/enquiries/:id/status` - (Admin only) Update inquiry status and admin notes

### Admin Overview (`/api/admin/stats`)
- `GET /api/admin/stats` - (Admin only) Total products, categories, enquiries, pending enquiries, stock breakdown

---

## 6. Security Approach
1. **Password Security:** Salted hashing with `bcrypt` (10 rounds).
2. **Token Security:** Standard JWT with cryptographic secret, expiration (7 days), stored in HTTP-only `SameSite=Lax` cookies, preventing XSS access.
3. **Role-Based Authorization (RBAC):** Middleware verifying user role (`admin`) on all administrative mutators.
4. **Input Sanitization & Validation:** Strict schema validation via `zod` for all payloads, rejecting unescaped or malicious fields.
5. **Rate Limiting:** `express-rate-limit` protecting auth endpoints and enquiry submission against brute-force / spam attacks.
6. **CORS & Headers:** Explicit origin verification, `helmet` security headers enabled.
7. **Safe Demonstration Disclaimers:** Visible disclaimers that product pricing and counterfeit detection claims represent illustrative demonstration data.

---

## 7. Testing Strategy
1. **API Integration Testing:** Automated script testing backend routes (auth lifecycle, validation rejections, product queries, enquiry flow, admin RBAC guards).
2. **Database Integration Testing:** Mongoose connection validation, index enforcement, schema validation checks.
3. **Frontend Component & Build Verification:** `npm run build` type-check and Next.js static asset compilation check.
4. **Cross-Browser & Responsive Layout Testing:** Responsive testing at mobile (375px), tablet (768px), and desktop (1280px+).
5. **Documentation Audit:** Generation of detailed test logs in `TESTING_REPORT.md`.
