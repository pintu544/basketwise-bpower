# Basketwise UI polish research

Reviewed 2026-12-08.

## Indian grocery and marketplace patterns

- Blinkit groups groceries under clear categories and makes the pack size, rupee price, and Add action easy to scan together. Basketwise can carry the same hierarchy in its own pack illustrations and palette. [Blinkit dairy, bread and eggs](https://blinkit.com/dc/?collection_uuid=b33208fc-433f-4219-843e-b7163f242094)
- Zepto uses category browsing and puts the quantity, price, and Add action on the product listing. Basketwise can keep comparison and marketplace browsing task-focused and give the seller a visible place on marketplace cards. [Zepto Bengaluru storefront](https://www.zepto.com/delivery-in-bangalore)
- BigBasket describes a search, add to basket, then checkout sequence. Basketwise can make these transitions easy to find with a cart summary and visual checkout progress. [BigBasket ordering walkthrough](https://www.bigbasket.com/fp/web/about-us/)
- Flipkart Seller Hub gives sellers distinct places to manage listings, inventory, and fulfillment. Basketwise can keep its existing section model and tighten the record layouts around status, stock, and available actions. [Flipkart Seller Hub](https://seller.flipkart.com/sell-online?login=true)

## Browser and accessibility guidance

- Modern Web Guidance covers semantic navigation, a visible current page, compact persistent bars, polite result and action updates, keyboard-visible focus, and compositor-friendly motion disabled for reduced-motion preferences. [Modern Web Guidance](https://www.npmjs.com/package/modern-web-guidance)
- A clean local build was inspected in Chromium at 390px and 1280px. The phone comparison header used about 91px before the hero and wrapped filters before the first product. Marketplace seller text shared a muted line with pack size. Cart targets were small and the checkout line total wrapped under the thumbnail. Vendor and admin views showed existing actions, with spaced rows and section titles that lacked counts. These observations come from the rendered app and its existing [global styles](../app/globals.css).
- The comparison fixture has eight matched packs and includes unavailable offers. The marketplace starts with a fixed local fixture and accepts stock updates during the demo. The source values support calculated savings and inventory-based messages. [Comparison fixtures](../fixtures/prices.ts) · [Marketplace fixtures](../fixtures/marketplace.ts)
