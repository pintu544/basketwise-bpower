# Basketwise UI polish decisions

## 1. What proves the work is complete?

On a phone, find an item and verify the displayed platform savings, recover from an empty search, add marketplace products, adjust the cart, and place a demo order. Then verify vendor and admin lists and actions with the existing demo accounts. Repeat layout checks on desktop and pass all three npm checks.

## 2. What visual direction fits the audience?

Use Impeccable Operate mode. Borrow the category browsing, pack and price hierarchy, and direct cart actions familiar to Indian quick-commerce shoppers. Keep the existing green, lime, paper, and illustrated pack identity. See [research.md](research.md).

## 3. Which offers qualify for a savings hint?

Use the difference in selling price for the same pack when the displayed Blinkit and Zepto offers are both in stock and their prices differ. Name the more expensive platform. Ties, single-platform views, and unavailable offers retain their existing price and availability treatment. Keep demo provenance visible next to the comparison controls and results.

## 4. Which results do category counts describe?

Count products matching the current query, platform, and stock settings before applying the selected category. “All groceries” shows that total. Clearing filters also restores default sort and returns focus to search.

## 5. When should marketplace stock and cart feedback appear?

Use the product’s inventory count. Display “Only X left” at 1–5, “Out of stock” at zero, and no urgency for higher counts. Confirm additions through the button and a polite announcement. The mobile cart bar counts units across the entire stored cart and totals them using catalog prices. A missing cart product makes the total unavailable and the cart link remains usable.

## 6. How do the mobile navigation and cart bar share space?

Below 680px, the bottom navigation has Compare, Shop, Cart, and Orders. Account remains accessible in the header. The marketplace and product pages show a separate cart summary link above the navigation when the cart has items. Page spacing and focus scrolling account for both bars and device safe areas.

## 7. What does checkout progress mean?

Cart highlights Cart, checkout highlights Details, and a successfully loaded customer order detail highlights Done. This tracks checkout completion. Fulfillment statuses stay in the order details. Order submission, retry, validation, address, and payment behavior follow the existing flow.

## 8. Which operational and failure states need review?

Cover empty collections, loading and permission errors, pending vendor approval, long labels, unavailable cart lines, and full carts. Section counts describe loaded records, and pills use shared styling with readable status text. Existing dashboard actions remain accessible at phone and desktop widths.

## 9. What are the delivery boundaries?

Use the existing Next.js/React stack, routes, APIs, data, authentication, dependency versions, and tests. Verify locally on port 3000 using the installed dependencies. Exclude live price feeds, new claims, checkout features, deployment, commits, and pushes.
