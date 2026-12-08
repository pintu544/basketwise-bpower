# Basketwise UI polish specification

## Problem

Shoppers need to see where a grocery pack costs less, keep their place while filtering on a phone, and understand what is in their marketplace cart. Vendors and admins need to scan records, statuses, and available actions quickly.

## Users

- Indian quick-commerce shoppers comparing equivalent packs across Blinkit and Zepto.
- Marketplace customers browsing listings, checking out, and reviewing demo orders.
- Vendors managing inventory and fulfillment, and admins reviewing vendors, catalog, categories, and orders.

## Functional requirements

1. The system SHALL explain the comparison purpose and demo pricing, show pack savings only between two displayed in-stock offers with different prices, and preserve existing offer details and controls.
2. The system SHALL keep comparison search and filters accessible while scrolling on mobile, show filtered category counts and a polite result count, and provide an empty-state reset that focuses search.
3. The system SHALL show marketplace seller names prominently, display inventory urgency for 1–5 units, confirm cart additions visually and politely, and show a mobile cart link with unit count and catalog-priced total while the cart contains items.
4. The system SHALL clarify order quantities and totals, give quantity steppers larger targets, and show Cart, Details, and Done on their corresponding checkout screens while preserving field validation, error and retry handling, and order behavior.
5. The system SHALL show vendor and admin section counts, consistent text status pills, scannable lists, and useful empty states while preserving every role action.
6. The system SHALL provide safe-area-aware mobile navigation below 680px with Compare, Shop, Cart, and Orders, an accessible current destination, and access to Account in the header.

## Non-functional requirements

- Check 320px, a representative 390px phone, both sides of the 680px breakpoint, and desktop for overlap, layout overflow, and focus visibility. Target 44×44 CSS pixels for controls where feasible.
- Use tabular numerals for prices, a green/lime/paper palette, and component corner radii up to 16px. Limit transitions to transform or opacity and suppress them for reduced motion.
- Add zero dependencies, routes, or API contract changes. Pass `npm test`, `npm run typecheck`, and `npm run build`. Verify each slice in a browser and through independent QA.

## Out of scope

- Live price integrations, data or inventory seeding changes, payment and delivery changes, new claims and testimonials, new assets or a rebrand, commit, push, and deployment.
