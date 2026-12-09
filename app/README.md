# Basketwise

Basketwise compares sample Blinkit and Zepto grocery prices and runs a demo marketplace with customer, vendor and admin workflows. The comparison catalog contains eight matched packs. The marketplace opens with nine listings across three vendors. Orders and payment confirmations are simulated.

## Run locally

Use Node.js 22.12 or newer and npm. Start in the `app` directory.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. A random process-local session key is used if `SESSION_SECRET` is empty. Set a unique secret in the host environment for deployment.

```sh
npm test
npm run typecheck
npm run build
npm start
```

## Demo walkthrough

| Role | Email | Password | Try this |
| --- | --- | --- | --- |
| Customer | `customer@demo` | `demo123` | Add Fresh Whole Milk and Basmati Rice from the marketplace, then place a demo order. Order detail shows Green Basket and Grain & Co. sub-orders with separate commissions. |
| Vendor | `vendor@demo` | `demo123` | Edit a Green Basket product, update stock or price, and advance the Green Basket part of the demo order. |
| Admin | `admin@demo` | `demo123` | Approve or reject a registered vendor, edit a commission, manage categories and products, and inspect all orders. |

The sign-in page can fill any demo account. To exercise registration, use a sample email such as `farm@example.test` and a demo-only password. Register through the Vendor page, switch to the admin demo account to approve the business, then sign back into the new vendor account to publish a product.

To check comparison, search for **milk** on the home page. Amul Milk 500 ml shows ₹34 on Blinkit and ₹32 on Zepto. Zepto is highlighted. Each offer displays its own timestamp, MRP, discount and availability.

The live demo is shared and ephemeral. Use sample values for addresses, account details and passwords.

## Architecture

- `app/` contains App Router pages and a single REST Route Handler. Client components call the same API a REST client uses. Layout and role views use plain CSS and locally rendered pack placeholders.
- `lib/adapters/` defines `PriceSourceAdapter`, the normalized offer shape, and the seeded `MockAdapter`. Comparison discounts are calculated from MRP. Sort and lowest-price badges consider in-stock offers in the current platform selection. Ties highlight both available offers.
- `lib/domain.ts` holds pure comparison, commission, role, and order split logic. The marketplace represents money as integer paise and commission rates in basis points. New vendors default to 1,000 basis points (10%). Grain & Co. is seeded at 12.5% to demonstrate per-vendor rates. Commission is rounded once per vendor subtotal and deducted from vendor payout.
- `lib/store.ts` creates a single `globalThis` store per Node process. Fixtures use stable identifiers and a fixed comparison timestamp. Each new process copies the fixtures and starts with empty orders. Within a process, fresh requests preserve prior writes.
- The browser stores cart IDs and quantities locally. Checkout validates the submitted quantities, availability and current prices before changing stock. The UI submits the total it displayed and asks for a new review if it changes. One synchronous Node operation validates and writes inventory and split orders. An idempotency key allows safe retries within the same process. Order items and commissions are snapshots, so editing a product or rate affects future orders.
- Login sets an HMAC-signed, eight-hour, HttpOnly, SameSite=Lax session cookie with Secure enabled over HTTPS. The server resolves the account and role on each protected API call. Product writes check ownership and vendor approval. Admins can manage all catalog entries and review all orders. Mutation handlers check browser origin when supplied.
- `db/schema.sql` holds Postgres DDL for users, vendors, categories, products, inventory, orders, vendor orders, items, payments, commissions, comparison products, platform prices and platforms. Comparison products have separate identities so equivalent packs can be mapped across platforms independently of local marketplace listings.

### Permitted price data

The current adapter makes zero network calls to Blinkit or Zepto. Its fixed fixtures are labeled as mock data. The dated offer values are a demonstration snapshot.

To add live data, obtain permission for an official API, partner feed or licensed dataset. Use browser automation only where the source’s terms explicitly permit it. Respect credentials, quotas, robots rules where applicable, contractual display and retention limits, and geographic restrictions. Do not bypass access controls, CAPTCHAs, rate limits or anti-bot systems.

Normalize upstream SKU or GTIN, brand, pack size, service area, price, MRP, stock and currency into equivalent packs. Preserve the platform, fetch time, source type and the authorized upstream reference. Cache per source and service area using an agreed TTL. Coalesce refreshes, honor `Retry-After`, back off on transient failures, and retain the last allowed snapshot with its actual timestamp and stale label. Treat location-sensitive offers as comparable only within the same service area. Add adapter contract tests before changing the mock adapter. The demo comparison is deterministic and requires no model service.

## REST API

JSON errors use `{"error":{"code":"CONFLICT","message":"…"}}`. Typical statuses are 400 for invalid input, 401 for missing or invalid authentication, 403 for denied roles and ownership, 404 for unavailable records, 405 for unsupported methods, and 409 for state conflicts. Send JSON bodies with `Content-Type: application/json`. Cookie-aware clients should retain the login cookie.

| Method | Path | Access | Request or response |
| --- | --- | --- | --- |
| GET | `/api/compare` | Public | `q`, `platform=blinkit\|zepto`, `inStock=true`, `sort=default\|price\|discount`, optional `category`. Returns `source` and compared `products`. |
| GET | `/api/products` | Public | Optional `q` and category ID via `category`. Returns visible products and categories. |
| GET | `/api/products/:id` | Public | Returns a visible product. |
| POST | `/api/products` | Approved vendor or admin | `name`, `pack`, `description`, `categoryId`, `pricePaise`, `stock`. Admin supplies `vendorId`. |
| PATCH, DELETE | `/api/products/:id` | Approved owner or admin | Update product fields or archive the product. Include `expectedStock` with stock changes to detect stale writes. |
| GET | `/api/categories` | Public | List categories. |
| GET, POST | `/api/vendors` | Public | List approved vendors, or apply with `name`, `description`, `email`, `password`. Application starts pending and issues a vendor cookie. |
| GET | `/api/vendors/me` | Vendor | Vendor profile, owned products, categories and owned sub-orders. |
| POST | `/api/auth/login` | Public | `email`, `password`. Returns `user` and sets the session cookie. |
| POST | `/api/auth/logout` | Public | Clears the session cookie. |
| GET | `/api/auth/me` | Public | Current `user` or `null`. |
| GET | `/api/orders` | Any signed-in role | Customers see their own orders, admins see all orders, and vendors get `vendorOrders` with only their own fulfillment sub-orders. |
| GET | `/api/orders/:id` | Customer or admin | Customers see their own order. Admins see any order. |
| POST | `/api/orders` | Customer | `items: [{ productId, quantity }]`, `address`, optional `expectedTotalPaise`. Optional `Idempotency-Key` header. Returns the parent order, line snapshots and vendor orders. |
| PATCH | `/api/vendor-orders/:id` | Vendor owner or admin | `status` advances placed → confirmed → packed → delivered. |
| GET | `/api/admin/vendors`, `/api/admin/products`, `/api/admin/orders` | Admin | Lists vendor applications, all active products, or all orders. |
| PATCH | `/api/admin/vendors/:id` | Admin | Set `status` to approved or rejected and/or update `commissionBps` (0–10,000). |
| POST | `/api/admin/categories` | Admin | Add category with `name`. |
| PATCH, DELETE | `/api/admin/categories/:id` | Admin | Change `name` or remove a category without active products. |

## Deployment

Deploy the app as one Linux Node.js process. Azure App Service can run a prebuilt standalone artifact. Configure the startup command as `node server.js`, enable HTTPS, and set `SESSION_SECRET` to a host-managed unique value. Build from `app/`, copy `.next/static` into the standalone directory, then ZIP the directory contents.

```sh
npm ci
npm run build
mkdir -p .next/standalone/.next/static
cp -R .next/static/. .next/standalone/.next/static/
(cd .next/standalone && zip -qr ../basketwise.zip .)
az webapp deploy --resource-group <group> --name <app-name> --src-path .next/basketwise.zip --type zip
curl --fail --silent --show-error "https://<host>/"
```

Configure the App Service runtime for Node.js 24 LTS. The host supplies the port. Use a single worker for the demo, because an instance restart, concurrent scale-out or serverless cold start resets or divides in-memory state. Netlify and multi-instance deployments should use persistent shared storage for the end-to-end marketplace. [Next.js standalone output](https://nextjs.org/docs/app/api-reference/config/next-config-js/output) · [Azure ZIP deployments](https://learn.microsoft.com/en-us/azure/app-service/deploy-zip)

For production, use Postgres or Supabase and managed authentication. Disable public demo logins, use revocable sessions and authorization policies, and use transactional checkout with row-level inventory locks and a unique idempotency record. Persist payment intent and payout events from a verified provider. Add vendor-specific fulfillment permissions, audit logs, monitoring, limits on write traffic, and a retention policy for account and delivery data.

## Spec and rubric coverage

| Area | Evidence |
| --- | --- |
| Comparison UX | `/` shows matched pack cards, price/MRP, percentage discounts, stock, lowest offer, platform, timestamp, search, filters and sorting. |
| Data approach | Typed adapter, local fixtures with provenance, and a permitted-source ingestion design. |
| Marketplace | `/marketplace`, `/product/:id`, `/cart`, `/checkout`, `/orders`, and order detail. |
| Vendor and admin | `/vendor/register`, `/vendor`, `/admin`. Vendor-owned catalog, inventory and fulfillment, and admin approvals, catalog, categories, orders and rates. |
| Orders and commissions | Split fulfillment, integer paise, per-vendor commission snapshots and payout on order detail and admin. |
| Backend | Structured REST API, signed demo sessions, role and ownership checks, input validation and Postgres DDL. |
| Verification | Vitest exercises comparison, access controls including HTTP 403, ownership, approval, split and rounding, atomic stock changes, stale totals, and idempotency. The production build and typecheck are separate scripts. |

MIT licensed.
