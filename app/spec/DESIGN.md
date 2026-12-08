# Basketwise UI polish design

## Architecture

- **Compare and navigate.** The comparison component keeps its existing filter state and `compareProducts` pipeline. A compact green hero explains pack comparison. A paper-backed toolbar groups search, counted category chips, and existing filters. On phones the toolbar sticks below the shorter brand header. Product cards keep the existing artwork, both offer rows, and their timestamps. Place the mock label and result count where they can be read alongside the cards.
- **Shop and check out.** Marketplace cards put the seller directly below the product and keep price and action together. The listing passes its full catalog response to the mobile cart summary. Product detail can load the full catalog for the summary when the cart has items. Both read the existing cart store. Cart and checkout share row layout and a clearly aligned summary. A shared progress list shows the current stage with text and `aria-current="step"`.
- **Operate.** Vendor and admin share count headings and status treatment. Compact rows group identity, price or numeric values, status, and existing actions. Let narrow rows wrap at predictable boundaries. Keep section switching and edit forms in their existing locations.
- **Shell and tokens.** Use the existing system sans, green for primary actions, lime for selected or positive cues, paper backgrounds, and neutral borders. Use a fixed rem type scale with breakpoint adjustments and a tighter vertical rhythm. Layer mobile cart above mobile navigation and reserve space for both. This applies the familiar category, pack, price, and action hierarchy from Blinkit, Zepto, and BigBasket and the inventory and fulfillment grouping from Flipkart Seller Hub. See [research.md](research.md).

## Data and API contracts

- Comparison uses the displayed offers for a single matched pack. A positive difference between two in-stock platform prices becomes a per-pack INR amount. Category counts use the search, platform, and stock-filtered products before category selection.
- Marketplace uses `ProductView.vendorName`, `stock`, and `pricePaise`. Sum integer paise across current cart lines, including items hidden by the listing filters. Display checked catalog totals and keep the cart link available when an item is missing.
- Data sources remain the current comparison adapter, `GET /api/products`, `GET /api/products/:id`, and the existing authenticated vendor, admin, and order resources. Checkout continues to send `items`, `address`, and `expectedTotalPaise` to `POST /api/orders` with its existing idempotency key. Dashboard writes and response shapes follow the contracts documented in [README.md](../README.md#rest-api).

## Risks and verification

1. **Misleading prices or stock.** Check real fixture values, ties, unavailable offers, single-platform results, stock thresholds, and old cart items. Retain the existing mock snapshot and simulated-payment wording.
2. **Fixed UI overlaps content.** Test phone portrait and landscape, desktop, zoom, keyboard focus, both sides of 680px, and reduced motion. Reserve scroll space for the header, toolbar, bottom navigation, and cart summary.
3. **Mutation regressions.** Exercise checkout rejection and retry, vendor inventory and fulfillment, admin approvals and commissions, and protected screens with the existing demo roles. Use an isolated local process for demo writes.
