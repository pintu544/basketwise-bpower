import type { CartLine, OrderItem, OrderStatus, Product, Role, Vendor, VendorOrder } from "./models";
import type { ComparisonProduct, Offer, Platform } from "./adapters/types";

export type ComparisonSort = "default" | "price" | "discount";
export interface ComparisonFilters {
  q?: string;
  platform?: Platform;
  inStock?: boolean;
  sort?: ComparisonSort;
  category?: string;
}

export function discountPercent(mrp: number, price: number) {
  return mrp > 0 ? Math.max(0, Math.round((1 - price / mrp) * 100)) : 0;
}

export function matchesSearch(text: string, query = "") {
  const normalized = text.toLowerCase();
  return query.trim().toLowerCase().split(/\s+/).every((word) => normalized.includes(word));
}

export function packSavings(offers: Offer[]) {
  const blinkit = offers.find((offer) => offer.platform === "blinkit" && offer.inStock);
  const zepto = offers.find((offer) => offer.platform === "zepto" && offer.inStock);
  if (!blinkit || !zepto) return null;

  const difference = Math.round(blinkit.price * 100) - Math.round(zepto.price * 100);
  return difference === 0 ? null : {
    amountPaise: Math.abs(difference),
    comparedWith: difference > 0 ? blinkit.platform : zepto.platform
  };
}

export function compareProducts(products: ComparisonProduct[], filters: ComparisonFilters = {}) {
  const results = products.flatMap((product) => {
    if (filters.category && product.category !== filters.category) return [];
    if (!matchesSearch(`${product.name} ${product.pack} ${product.category}`, filters.q)) return [];
    const offers = product.offers.filter((offer) =>
      (!filters.platform || offer.platform === filters.platform) && (!filters.inStock || offer.inStock)
    );
    if (!offers.length) return [];
    const available = offers.filter((offer) => offer.inStock);
    const lowestPrice = available.length ? Math.min(...available.map((offer) => offer.price)) : null;
    const bestDiscount = Math.max(0, ...available.map((offer) => discountPercent(offer.mrp, offer.price)));
    return [{ ...product, offers, lowestPrice, bestDiscount }];
  });

  if (filters.sort === "price") {
    results.sort((a, b) => (a.lowestPrice ?? Infinity) - (b.lowestPrice ?? Infinity));
  }
  if (filters.sort === "discount") results.sort((a, b) => b.bestDiscount - a.bestDiscount);
  return results;
}

export const DEFAULT_COMMISSION_BPS = 1000;
export const MAX_QUANTITY = 99;
export const orderStatuses: OrderStatus[] = ["placed", "confirmed", "packed", "delivered"];

export function hasRole(account: { role: Role } | null, roles: Role[]) {
  return account !== null && roles.includes(account.role);
}

export function canManageProduct(actor: { role: Role; id: string }, vendor: Vendor) {
  return actor.role === "admin" ||
    (actor.role === "vendor" && actor.id === vendor.ownerId && vendor.status === "approved");
}

export function nextStatus(status: OrderStatus) {
  return orderStatuses[orderStatuses.indexOf(status) + 1];
}

export function commissionFor(amountPaise: number, commissionBps: number) {
  return Math.round(amountPaise * commissionBps / 10_000);
}

interface PricedItem extends OrderItem {
  vendorId: string;
}

export function priceLine(product: Product, item: CartLine): PricedItem {
  return {
    productId: product.id, vendorId: product.vendorId, name: product.name, pack: product.pack,
    quantity: item.quantity, unitPricePaise: product.pricePaise, totalPaise: product.pricePaise * item.quantity
  };
}

export function splitOrder(
  items: PricedItem[], vendors: ReadonlyMap<string, Vendor>, orderId: string, makeId: () => string
): VendorOrder[] {
  const groups = new Map<string, OrderItem[]>();
  for (const { vendorId, ...item } of items) {
    const group = groups.get(vendorId) ?? [];
    group.push(item);
    groups.set(vendorId, group);
  }
  return [...groups].map(([vendorId, group]) => {
    const vendor = vendors.get(vendorId);
    if (!vendor) throw new Error("Order contains an unknown vendor.");
    const subtotalPaise = group.reduce((sum, item) => sum + item.totalPaise, 0);
    const commissionPaise = commissionFor(subtotalPaise, vendor.commissionBps);
    return {
      id: makeId(), orderId, vendorId, vendorName: vendor.name, status: "placed", items: group,
      subtotalPaise, commissionBps: vendor.commissionBps, commissionPaise, payoutPaise: subtotalPaise - commissionPaise
    };
  });
}
