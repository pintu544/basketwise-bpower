import { comparisonFixtures, snapshotTime } from "../../fixtures/prices";
import type { ComparisonProduct, Platform, PriceSourceAdapter } from "./types";

export class MockAdapter implements PriceSourceAdapter {
  async list(): Promise<ComparisonProduct[]> {
    const platforms: Platform[] = ["blinkit", "zepto"];
    return comparisonFixtures.map((product) => ({
      id: product.id,
      name: product.name,
      pack: product.pack,
      category: product.category,
      offers: platforms.map((platform) => ({
        platform,
        price: product[platform],
        mrp: product.mrp,
        inStock: !("unavailable" in product && product.unavailable === platform),
        fetchedAt: snapshotTime,
        sourceType: "mock"
      }))
    }));
  }
}
