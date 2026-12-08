-- PostgreSQL schema for the persistent version. Demo code uses the in-memory store.
-- Store INR money as integer paise and commission rates in basis points.
BEGIN;

CREATE TABLE users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text NOT NULL CHECK (length(email) BETWEEN 3 AND 254),
    display_name text NOT NULL,
    role text NOT NULL CHECK (role IN ('customer', 'vendor', 'admin')),
    password_hash text,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_normalized_idx ON users (lower(email));

CREATE TABLE vendors (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id uuid NOT NULL UNIQUE REFERENCES users(id),
    name text NOT NULL,
    description text NOT NULL,
    status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    commission_bps integer NOT NULL DEFAULT 1000 CHECK (commission_bps BETWEEN 0 AND 10000),
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX vendors_status_idx ON vendors (status);

CREATE TABLE categories (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL
);
CREATE UNIQUE INDEX categories_name_normalized_idx ON categories (lower(name));

CREATE TABLE products (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    vendor_id uuid NOT NULL REFERENCES vendors(id),
    category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
    name text NOT NULL,
    description text NOT NULL,
    pack_size text NOT NULL,
    image_key text NOT NULL DEFAULT 'generic',
    price_paise bigint NOT NULL CHECK (price_paise > 0),
    archived_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    CHECK (category_id IS NOT NULL OR archived_at IS NOT NULL)
);
CREATE INDEX products_vendor_idx ON products (vendor_id);
CREATE INDEX products_category_idx ON products (category_id);

CREATE TABLE inventory (
    product_id uuid PRIMARY KEY REFERENCES products(id),
    units integer NOT NULL DEFAULT 0 CHECK (units >= 0),
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE orders (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id uuid NOT NULL REFERENCES users(id),
    customer_name_snapshot text NOT NULL,
    delivery_address text NOT NULL,
    total_paise bigint NOT NULL CHECK (total_paise > 0),
    idempotency_key text,
    request_fingerprint text,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (customer_id, idempotency_key),
    CHECK ((idempotency_key IS NULL) = (request_fingerprint IS NULL))
);
CREATE INDEX orders_customer_date_idx ON orders (customer_id, created_at DESC);

CREATE TABLE vendor_orders (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id uuid NOT NULL REFERENCES orders(id),
    vendor_id uuid NOT NULL REFERENCES vendors(id),
    vendor_name_snapshot text NOT NULL,
    status text NOT NULL DEFAULT 'placed' CHECK (status IN ('placed', 'confirmed', 'packed', 'delivered')),
    subtotal_paise bigint NOT NULL CHECK (subtotal_paise > 0),
    updated_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (order_id, vendor_id)
);
CREATE INDEX vendor_orders_vendor_status_idx ON vendor_orders (vendor_id, status);

CREATE TABLE order_items (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    vendor_order_id uuid NOT NULL REFERENCES vendor_orders(id),
    product_id uuid NOT NULL REFERENCES products(id),
    name_snapshot text NOT NULL,
    pack_snapshot text NOT NULL,
    unit_price_paise bigint NOT NULL CHECK (unit_price_paise > 0),
    quantity integer NOT NULL CHECK (quantity BETWEEN 1 AND 99),
    total_paise bigint GENERATED ALWAYS AS (unit_price_paise * quantity) STORED,
    UNIQUE (vendor_order_id, product_id)
);
CREATE INDEX order_items_product_idx ON order_items (product_id);

CREATE TABLE payments (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id uuid NOT NULL UNIQUE REFERENCES orders(id),
    amount_paise bigint NOT NULL CHECK (amount_paise > 0),
    currency char(3) NOT NULL DEFAULT 'INR' CHECK (currency = 'INR'),
    provider text NOT NULL,
    provider_reference text,
    status text NOT NULL CHECK (status IN ('simulated', 'pending', 'paid', 'failed', 'refunded')),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (provider, provider_reference)
);

CREATE TABLE commissions (
    vendor_order_id uuid PRIMARY KEY REFERENCES vendor_orders(id),
    rate_bps integer NOT NULL CHECK (rate_bps BETWEEN 0 AND 10000),
    subtotal_paise bigint NOT NULL CHECK (subtotal_paise > 0),
    amount_paise bigint GENERATED ALWAYS AS
        (round(subtotal_paise::numeric * rate_bps / 10000)::bigint) STORED,
    payout_paise bigint GENERATED ALWAYS AS
        (subtotal_paise - round(subtotal_paise::numeric * rate_bps / 10000)::bigint) STORED
);

CREATE TABLE platforms (
    id text PRIMARY KEY,
    display_name text NOT NULL UNIQUE
);

CREATE TABLE comparison_products (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    pack_size text NOT NULL,
    category_name text NOT NULL,
    gtin text UNIQUE
);

CREATE TABLE product_prices (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    comparison_product_id uuid NOT NULL REFERENCES comparison_products(id),
    platform_id text NOT NULL REFERENCES platforms(id),
    service_area text NOT NULL,
    price_paise bigint NOT NULL CHECK (price_paise >= 0),
    mrp_paise bigint NOT NULL CHECK (mrp_paise >= price_paise),
    in_stock boolean NOT NULL,
    fetched_at timestamptz NOT NULL,
    source_type text NOT NULL
        CHECK (source_type IN ('mock', 'official_api', 'partner_feed', 'licensed', 'permitted_automation')),
    source_reference text,
    UNIQUE (comparison_product_id, platform_id, service_area, fetched_at)
);
CREATE INDEX product_prices_latest_idx
    ON product_prices (comparison_product_id, platform_id, service_area, fetched_at DESC);

INSERT INTO platforms (id, display_name) VALUES ('blinkit', 'Blinkit'), ('zepto', 'Zepto');

COMMIT;
