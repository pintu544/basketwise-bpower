import { DEFAULT_COMMISSION_BPS } from "../lib/domain";
import type { Account, Category, Product, Vendor } from "../lib/models";

export const demoAccounts: Account[] = [
  { id: "demo-customer", email: "customer@demo", name: "Demo Customer", role: "customer" },
  { id: "demo-vendor", email: "vendor@demo", name: "Green Basket", role: "vendor" },
  { id: "demo-admin", email: "admin@demo", name: "Demo Admin", role: "admin" },
  { id: "grain-owner", email: "grain-owner@demo", name: "Grain & Co.", role: "vendor" },
  { id: "orchard-owner", email: "orchard-owner@demo", name: "Orchard Lane", role: "vendor" }
];

export const categories: Category[] = [
  { id: "dairy", name: "Dairy & Bakery" }, { id: "pantry", name: "Pantry" },
  { id: "produce", name: "Fresh Produce" }, { id: "drinks", name: "Drinks" }
];

export const vendors: Vendor[] = [
  { id: "green-basket", ownerId: "demo-vendor", name: "Green Basket", description: "Dairy, bakery and everyday staples.", status: "approved", commissionBps: DEFAULT_COMMISSION_BPS },
  { id: "grain-and-co", ownerId: "grain-owner", name: "Grain & Co.", description: "Pantry essentials for home cooking.", status: "approved", commissionBps: 1250 },
  { id: "orchard-lane", ownerId: "orchard-owner", name: "Orchard Lane", description: "Fruit, honey and coffee.", status: "approved", commissionBps: DEFAULT_COMMISSION_BPS }
];

const catalog = [
  ["whole-milk", "green-basket", "dairy", "Fresh Whole Milk", "500 ml", "Pasteurised whole milk for tea, coffee and breakfast.", "milk", 3600, 36],
  ["sourdough", "green-basket", "dairy", "Sourdough Loaf", "400 g", "A tangy, slow-fermented loaf with a crisp crust.", "bread", 12500, 15],
  ["set-curd", "green-basket", "dairy", "Set Curd", "400 g", "Plain set curd with a creamy texture.", "curd", 5500, 24],
  ["whole-wheat-atta", "grain-and-co", "pantry", "Whole Wheat Atta", "5 kg", "Stone-ground whole wheat flour for soft rotis.", "atta", 26500, 18],
  ["basmati-rice", "grain-and-co", "pantry", "Basmati Rice", "1 kg", "Aromatic long-grain rice for everyday meals.", "rice", 16900, 26],
  ["rolled-oats", "grain-and-co", "pantry", "Rolled Oats", "500 g", "Whole rolled oats for porridge or overnight oats.", "oats", 9900, 16],
  ["orchard-apples", "orchard-lane", "produce", "Orchard Apples", "500 g", "A small pack of crisp red apples.", "apples", 11500, 21],
  ["wildflower-honey", "orchard-lane", "pantry", "Wildflower Honey", "250 g", "Floral honey for spreading, drizzling or stirring into tea.", "honey", 17900, 12],
  ["filter-coffee", "orchard-lane", "drinks", "Filter Coffee", "200 g", "A medium-dark ground coffee for a South Indian filter.", "coffee", 21000, 14]
] as const;

export const products: Product[] = catalog.map(([id, vendorId, categoryId, name, pack, description, art, pricePaise, stock]) =>
  ({ id, vendorId, categoryId, name, pack, description, art, pricePaise, stock, archived: false }));
