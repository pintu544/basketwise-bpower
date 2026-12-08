export const platformNames = { blinkit: "Blinkit", zepto: "Zepto" } as const;
export type Platform = keyof typeof platformNames;
export type SourceType = "mock" | "official_api" | "partner_feed" | "licensed" | "permitted_automation";

export interface Offer {
  platform: Platform;
  price: number;
  mrp: number;
  inStock: boolean;
  fetchedAt: string;
  sourceType: SourceType;
}

export interface ComparisonProduct {
  id: string;
  name: string;
  pack: string;
  category: string;
  offers: Offer[];
}

export interface PriceSourceAdapter {
  list(): Promise<ComparisonProduct[]>;
}
