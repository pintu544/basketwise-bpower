import { describe, expect, it } from "vitest";
import { MockAdapter } from "../lib/adapters/mock-adapter";
import { compareProducts, discountPercent, packSavings } from "../lib/domain";

describe("comparison", () => {
  it("finds milk case-insensitively and identifies Zepto as lowest", async () => {
    const result = compareProducts(await new MockAdapter().list(), { q: "  MILK " });
    expect(result).toHaveLength(1);
    expect(result[0].offers.map((offer) => [offer.platform, offer.price])).toEqual([["blinkit", 34], ["zepto", 32]]);
    expect(result[0].lowestPrice).toBe(32);
    expect(result[0].offers.every((offer) => offer.fetchedAt && offer.sourceType === "mock")).toBe(true);
  });

  it("applies stock and platform filtering to the same offer", async () => {
    const products = await new MockAdapter().list();
    expect(compareProducts(products, { q: "dahi", platform: "blinkit", inStock: true })).toEqual([]);
    expect(compareProducts(products, { q: "dahi" })[0].lowestPrice).toBe(48);
  });

  it("sorts on available prices and percentage discount", async () => {
    const products = await new MockAdapter().list();
    const prices = compareProducts(products, { sort: "price" }).map((item) => item.lowestPrice);
    const discounts = compareProducts(products, { sort: "discount" }).map((item) => item.bestDiscount);
    expect(prices).toEqual([...prices].sort((a, b) => Number(a) - Number(b)));
    expect(discounts).toEqual([...discounts].sort((a, b) => b - a));
    expect(discountPercent(36, 32)).toBe(11);
  });

  it("reports pack savings only for two available platform offers at different prices", async () => {
    const products = await new MockAdapter().list();
    const [milk] = compareProducts(products, { q: "milk" });
    expect(packSavings(milk.offers)).toEqual({ amountPaise: 200, comparedWith: "blinkit" });
    expect(packSavings(compareProducts(products, { q: "oil" })[0].offers))
      .toEqual({ amountPaise: 400, comparedWith: "zepto" });
    expect(packSavings(compareProducts(products, { q: "dahi" })[0].offers)).toBeNull();
    expect(packSavings(compareProducts(products, { q: "milk", platform: "zepto" })[0].offers)).toBeNull();
    expect(packSavings(milk.offers.map((offer) => ({ ...offer, price: 32 })))).toBeNull();
  });
});
