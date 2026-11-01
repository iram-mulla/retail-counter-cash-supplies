# Retail Counter & Cash Handling Supplies

> **B2B Product Catalogue, Technical Specifications, Comparison, and Ordering Platform**  
> *Development Milestone 1–8: 45% Complete Foundation*

---

## 1. Project Background

**Retail Counter & Cash Handling Supplies** is a modern B2B commercial catalog and requisition platform tailored for retail businesses, financial branches, supermarkets, and cash management operations.

The platform provides a specialized catalog across four core cash handling product divisions:
1. **Counterfeit Note Detector Pens** (Chemical reactive iodine markers & 365nm UV LED detectors)
2. **Money-Counting Elastic Bands** (85% pure natural crepe rubber teller bands & color-coded denominations)
3. **Duplicate Credit Card Slip Books** (Carbonless NCR duplicate and triplicate transaction imprint books)
4. **Numbered Tamper-Evident Cash Bank Deposit Bags** (Self-sealing VOID tape, sequential barcode serialization, and audit stubs)

---

## 2. Mandatory Technology Stack

- **Frontend:** Next.js 14.2 (App Router), React 18, TypeScript, Tailwind CSS, Lucide React icons, Zod validation
- **Backend:** Node.js v22, Express.js 4.21, TypeScript, REST APIs, Helmet, Morgan, Cookie-Parser
- **Database:** MongoDB Community Server (v8.2.5), Mongoose 8.9 ODM
- **Authentication:** Salted bcrypt password hashing (10 rounds) + JWT stored in secure HTTP-only cookies
- **Architecture:** Clean decoupled monorepo (`frontend/` and `backend/` strictly separate)

---

## 3. Quickstart & Installation Guide

### Prerequisites
- Node.js >= 18.x (v22 recommended)
- MongoDB >= 6.x (Local instance running on `mongodb://127.0.0.1:27017`)
- npm >= 9.x

### 1. Clone & Setup Repositories

```bash
git clone <repository-url>
cd "Retail Counter & Cash Handling  Supplies"
```

### 2. Configure Environment Files

Backend configuration (`backend/.env`):
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/retail_cash_supplies
JWT_SECRET=retail_cash_handling_jwt_secret_key_2026_secure
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:3000
ADMIN_SETUP_SECRET=cash_supplies_admin_bootstrap_secret_99
```

Frontend configuration (`frontend/.env.local`):
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_APP_NAME="Retail Counter & Cash Handling Supplies"
```

### 3. Install Dependencies & Seed Database

```bash
# Install backend dependencies
cd backend && npm install

# Install frontend dependencies
cd ../frontend && npm install

# Compile & Seed realistic demonstration data into MongoDB
cd ../backend
node ./dist/scripts/seed.js
```

### 4. Run Development or Production Servers

Start Backend API Server (Port 5000):
```bash
node ./backend/dist/server.js
# Backend listening on http://localhost:5000
# Health check: http://localhost:5000/api/health
```

Start Frontend Client Server (Port 3000):
```bash
node ./frontend/node_modules/next/dist/bin/next start ./frontend -p 3000
# Accessible in your browser at http://localhost:3000
```

---

## 4. Demo Reviewer Accounts

Pre-seeded accounts are provided for immediate evaluator sign-in:

| Role | Email Address | Password | Privileges |
|---|---|---|---|
| **Administrator** | `admin@retailcashsupplies.demo` | `AdminPass123!` | Full Admin Console, Product CRUD, Categories, Enquiry Desk |
| **Customer** | `buyer@apexretail.demo` | `CustomerPass123!` | Customer browsing, comparison, enquiry submission |

*(On the `/login` page, convenient one-click demo prefill buttons are provided to instantly test both personas).*

---

## 5. Automated REST API Test Suite

An automated integration test script exercises all 19 backend REST endpoints, role-based authorization guards, and Zod schema validations:

```bash
node ./backend/dist/scripts/testApi.js
```

**Expected Result:**
```
==============================================
TEST RESULTS: 19 PASSED, 0 FAILED
==============================================
```

---

## 6. Monorepo Project Structure

```
Retail Counter & Cash Handling  Supplies/
│
├── frontend/                               # Next.js 14 Frontend Application
│   ├── app/                                # Next.js App Router
│   │   ├── layout.tsx                      # Root layout, Auth & Compare providers
│   │   ├── page.tsx                        # Professional B2B Homepage
│   │   ├── categories/[slug]/page.tsx      # Dynamic category division pages
│   │   ├── products/page.tsx               # Product catalog, multi-filters, search
│   │   ├── products/[slug]/page.tsx        # Specifications table, image gallery, quote form
│   │   ├── compare/page.tsx                # Side-by-side specification comparison matrix
│   │   ├── enquiry/page.tsx                # B2B wholesale enquiry portal
│   │   ├── login/page.tsx                  # Sign in (Customer & Admin)
│   │   ├── register/page.tsx               # B2B account registration
│   │   └── admin/                          # Protected Administrative Dashboard
│   │       ├── layout.tsx                  # Admin authentication gate & sidebar
│   │       ├── page.tsx                    # Executive KPIs & stock breakdown
│   │       ├── products/page.tsx           # Product CRUD & spec editor
│   │       ├── categories/page.tsx         # Category division manager
│   │       └── enquiries/page.tsx          # Commercial enquiry workflow desk
│   ├── components/                         # Modular reusable UI components
│   ├── context/                            # AuthContext & CompareContext
│   ├── lib/                                # API client
│   └── types/                              # Shared TypeScript types
│
├── backend/                                # Express.js REST API
│   ├── src/
│   │   ├── config/                         # DB connection & env loader
│   │   ├── controllers/                    # Request handlers
│   │   ├── middleware/                     # JWT auth, RBAC, Zod validation, error handler
│   │   ├── models/                         # Mongoose schemas (User, Category, Product, Enquiry)
│   │   ├── routes/                         # Express Routers
│   │   ├── scripts/                        # Database seeder & API test suite
│   │   ├── utils/                          # JWT sign/verify, slugify
│   │   ├── validators/                     # Zod schemas
│   │   └── server.ts                       # Server bootstrap
│   └── dist/                               # Compiled JavaScript
│
├── DEVELOPMENT_PLAN.md                     # Roadmap and milestone breakdown
├── API_DOCUMENTATION.md                    # Detailed REST API specification
├── DATABASE_SCHEMA.md                      # MongoDB schema & ER diagrams
├── TESTING_REPORT.md                       # Comprehensive testing outcomes (41/41 passed)
├── PROGRESS_REPORT.md                      # 45% Milestone completion audit
├── .gitignore
└── README.md
```

---

## 7. Development Milestones & Progress

- [x] **Milestone 1:** Project Setup & Monorepo Architecture (5%)
- [x] **Milestone 2:** UI Foundation, Theme & Reusable Components (6%)
- [x] **Milestone 3:** Dual-Role Authentication & Protected Guards (7%)
- [x] **Milestone 4:** Backend REST APIs, MongoDB Models & Seed Data (9%)
- [x] **Milestone 5:** Customer Product Modules (Categories, Catalog, Details) (9%)
- [x] **Milestone 6:** Admin Management Dashboard & Product CRUD (5%)
- [x] **Milestone 7:** Side-by-Side Product Comparison Matrix (2%)
- [x] **Milestone 8:** Customer B2B Enquiry Workflow & Storage (2%)

**Total Delivered Progress: 45.0%** (Verified and ready for supervisor review).
