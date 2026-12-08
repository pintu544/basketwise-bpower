# Design
Audience: B-Power evaluators (AI-powered full-stack/product builder role) + Indian quick-commerce users.
Visual: clean commerce UI, green (Blinkit-ish) vs purple (Zepto-ish) platform chips — neutral, no logo copying.
Mobile-first cards, lowest-price badge, sticky cart. No purple gradients, no fake claims; mock data labelled.
Pages: / (compare), /marketplace, /product/[id], /cart, /checkout, /orders, /vendor, /admin, /login, /architecture
API: /api/compare, /api/products, /api/vendors, /api/orders, /api/auth/*, /api/admin/*
Data layer: lib/store.ts seeded store; lib/adapters/ price source interface + mock; lib/domain.ts split+commission.
Postgres DDL: db/schema.sql documenting all 11 entities + FKs/indexes.
Errors: {error:{code,message}}; validation with zod-like manual checks (avoid heavy deps if possible).

## Interface implementation

Basketwise uses a warm paper background, ink-green search and action surfaces, and individually colored pack placeholders. Like the referenced grocery apps, search is immediately available and pack size stays next to the item name. Each comparison card shows two aligned offers, with the available low price emphasized. Marketplace, seller, and admin screens use the same controls and status vocabulary. See [research](research.md).
