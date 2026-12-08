# B-Power Task — AI-Powered Quick-Commerce Aggregator & Multi-Vendor Platform
Due 13 Dec 2026. Submit form https://forms.gle/XHEBKJoaSbwHq2X77 (NOT in this build run).

## Task 1 — Price comparison (Blinkit vs Zepto)
Search, product image, prices, discount, availability, lowest-price highlight, platform + timestamp, filter/sort.
Sample: Amul Milk 34/32, Tata Salt 28/26, Aashirvaad Atta 265/259, Fortune Oil 145/149, Maggi 14/15 (Blinkit/Zepto ₹).
Mock data allowed; sound real-data approach required.
CONSTRAINT: permitted sources only. NO anti-bot bypass/CAPTCHA evasion/ToS-violating scraping.
Design: `PriceSourceAdapter` interface + `MockAdapter` (seeded) + documented permitted pipeline
(official APIs / partner feeds / licensed data providers; browser automation only where terms permit),
with caching, rate-limit respect, provenance (platform, fetched_at, source type) on every price.

## Task 2 — Multi-vendor marketplace
Customer: listing, detail, search, cart, checkout, order history.
Vendor: register, CRUD products, price/inventory, orders, status updates.
Admin: approve/reject vendors, products/categories, all orders.
Bonus: order splitting per vendor + commission calculation.
Seed ≥2 vendors, ≥5 products (seed 3 vendors, 8+ products).

## Task 3 — Backend/DB architecture
Entities: Users, Vendors, Products, Categories, Inventory, Orders, Order_Items, Payments,
Commissions, Product_Prices, Platforms. REST CRUD, auth + RBAC, validation, structured errors.
Document Postgres schema (DDL in repo) even though demo runtime uses seeded in-memory/file store.

## Task 4 — Delivery
Public GitHub repo, README, .env.example, live deployment (Azure preferred / Netlify; never company Vercel/Render).

## Stack decision (pragmatic, free deploy)
Next.js (App Router, TypeScript) single app: UI + REST API routes + seeded store.
Auth: demo role accounts (customer/vendor/admin) with signed cookie session + RBAC guards on API routes;
document production path (Supabase/Postgres + proper auth). Tests: node test runner / vitest for core logic
(price comparison, cart split, commission, RBAC). No external paid services.

## Acceptance
- Search "milk" → Amul Milk both prices, Zepto lowest highlighted, timestamps shown.
- Sort by price/discount, filter in-stock/platform.
- Customer checkout with items from 2 vendors → order split into vendor sub-orders, commission per vendor.
- Vendor can CRUD own product only; admin approves vendor; RBAC enforced server-side (403 tests).
- Build + tests + typecheck pass; live URL 200.
