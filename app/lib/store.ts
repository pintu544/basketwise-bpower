import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { categories, demoAccounts, products, vendors } from "../fixtures/marketplace";
import type { Account, Order, Product } from "./models";

export interface StoredUser extends Account {
  passwordHash: string;
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function checkPassword(password: string, hash: string) {
  const [salt, value] = hash.split(":");
  return timingSafeEqual(scryptSync(password, salt, 64), Buffer.from(value, "hex"));
}

export function publicAccount({ id, email, name, role }: StoredUser): Account {
  return { id, email, name, role };
}

function createStore() {
  const demoHash = hashPassword("demo123");
  return {
    users: new Map(demoAccounts.map((account) => [
      account.id, { ...account, passwordHash: ["demo-customer", "demo-vendor", "demo-admin"].includes(account.id) ? demoHash : "" }
    ])),
    demoHash,
    vendors: new Map(vendors.map((vendor) => [vendor.id, { ...vendor }])),
    categories: new Map(categories.map((category) => [category.id, { ...category }])),
    products: new Map<string, Product>(products.map((product) => [product.id, { ...product }])),
    orders: new Map<string, Order>(),
    checkoutKeys: new Map<string, { orderId: string; fingerprint: string }>(),
    sessionSecret: process.env.SESSION_SECRET || randomBytes(32).toString("hex")
  };
}

const shared = globalThis as typeof globalThis & { basketwiseStore?: ReturnType<typeof createStore> };
export const store = shared.basketwiseStore ??= createStore();

export function viewProduct(product: Product) {
  return {
    ...product,
    vendorName: store.vendors.get(product.vendorId)?.name ?? "Vendor",
    categoryName: store.categories.get(product.categoryId)?.name ?? "Uncategorized"
  };
}

export function isPublicProduct(product: Product) {
  return !product.archived && store.vendors.get(product.vendorId)?.status === "approved";
}
