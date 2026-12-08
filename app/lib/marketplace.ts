import { randomUUID } from "node:crypto";
import { canManageProduct, matchesSearch, MAX_QUANTITY, nextStatus, priceLine, splitOrder } from "./domain";
import { ApiError, conflict, invalid, missing } from "./http";
import type { Account, CartLine, Order, Product } from "./models";
import { isPublicProduct, store, viewProduct } from "./store";
import { integer, object, string, type JsonObject } from "./validation";

export function catalog(query: URLSearchParams) {
  const q = query.get("q") ?? "";
  if (q.length > 120) invalid("Search must be 120 characters or fewer.");
  const category = query.get("category");
  return {
    products: [...store.products.values()].filter((product) => {
      if (!isPublicProduct(product) || (category && product.categoryId !== category)) return false;
      const { vendorName, categoryName } = viewProduct(product);
      return matchesSearch(`${product.name} ${product.description} ${vendorName} ${categoryName}`, q);
    }).map(viewProduct),
    categories: [...store.categories.values()]
  };
}

export function productDetail(id: string) {
  const product = store.products.get(id);
  if (!product || !isPublicProduct(product)) return missing("Product is unavailable.");
  return viewProduct(product);
}

export function managedProduct(actor: Account, id: string) {
  const product = store.products.get(id);
  if (!product || product.archived) return missing("Product not found.");
  const vendor = store.vendors.get(product.vendorId);
  if (!vendor || !canManageProduct(actor, vendor)) {
    throw new ApiError(403, "FORBIDDEN", "Only the approved product owner or an admin can edit this product.");
  }
  return product;
}

export function productFields(data: JsonObject, previous?: Product) {
  const categoryId = string(data.categoryId === undefined ? previous?.categoryId : data.categoryId, "Category", 1, 120);
  if (!store.categories.has(categoryId)) invalid("Choose an existing category.");
  return {
    categoryId,
    name: string(data.name === undefined ? previous?.name : data.name, "Name", 2, 80),
    pack: string(data.pack === undefined ? previous?.pack : data.pack, "Pack size", 1, 40),
    description: string(data.description === undefined ? previous?.description : data.description, "Description", 2, 500),
    pricePaise: integer(data.pricePaise === undefined ? previous?.pricePaise : data.pricePaise, "Price in paise", 1, 10_000_000),
    stock: integer(data.stock === undefined ? previous?.stock : data.stock, "Stock", 0, 100_000)
  };
}

function cartLines(value: unknown) {
  if (!Array.isArray(value) || !value.length || value.length > 50) return invalid("Add between 1 and 50 items to the cart.");
  const counts = new Map<string, number>();
  for (const line of value) {
    const record = object(line);
    const id = string(record.productId, "Product ID", 1, 120);
    const count = integer(record.quantity, "Quantity", 1, MAX_QUANTITY);
    const total = (counts.get(id) ?? 0) + count;
    if (total > MAX_QUANTITY) invalid(`Quantity per product cannot exceed ${MAX_QUANTITY}.`);
    counts.set(id, total);
  }
  return [...counts].map(([productId, quantity]): CartLine => ({ productId, quantity }))
    .sort((a, b) => a.productId.localeCompare(b.productId));
}

export function checkout(actor: Account, data: JsonObject, idempotencyKey: string | null) {
  const items = cartLines(data.items);
  const address = string(data.address, "Delivery address", 8, 300);
  const key = idempotencyKey ? `${actor.id}:${string(idempotencyKey, "Idempotency key", 8, 100)}` : null;
  const expectedTotalPaise = data.expectedTotalPaise === undefined
    ? undefined : integer(data.expectedTotalPaise, "Expected total in paise", 1, 50_000_000_000);
  const fingerprint = JSON.stringify({ items, address, expectedTotalPaise });
  const recorded = key ? store.checkoutKeys.get(key) : undefined;
  if (recorded) {
    if (recorded.fingerprint !== fingerprint) return conflict("This checkout key was used for a different order.");
    const order = store.orders.get(recorded.orderId);
    if (order) return { order, created: false };
  }

  const selected = items.map((item) => {
    const product = store.products.get(item.productId);
    if (!product || !isPublicProduct(product)) return conflict("A cart item is no longer available. Review your cart.");
    if (product.stock < item.quantity) return conflict(`Only ${product.stock} units of ${product.name} are available. Review your cart.`);
    return { product, item };
  });
  const id = randomUUID();
  const vendorOrders = splitOrder(selected.map(({ product, item }) => priceLine(product, item)), store.vendors, id, randomUUID);
  const totalPaise = vendorOrders.reduce((total, part) => total + part.subtotalPaise, 0);
  if (expectedTotalPaise !== undefined && totalPaise !== expectedTotalPaise) {
    return conflict("The order total changed. Review the updated prices and try again.");
  }
  const order: Order = {
    id, customerId: actor.id, customerName: actor.name, address, createdAt: new Date().toISOString(),
    totalPaise, paymentMethod: "demo", vendorOrders
  };
  // No awaits between validation and insertion. All mutations apply in the same Node process turn.
  for (const { product, item } of selected) product.stock -= item.quantity;
  store.orders.set(id, order);
  if (key) store.checkoutKeys.set(key, { orderId: id, fingerprint });
  return { order, created: true };
}

export function ordersFor(actor: Account) {
  return [...store.orders.values()].reverse().filter((order) => actor.role === "admin" || order.customerId === actor.id);
}

export function vendorOrdersFor(vendorId: string) {
  return [...store.orders.values()].reverse().flatMap(({ vendorOrders, address, customerName, createdAt }) =>
    vendorOrders.filter((order) => order.vendorId === vendorId).map((order) => ({ ...order, address, customerName, createdAt })));
}

export function fulfill(actor: Account, vendorOrderId: string, next: unknown) {
  for (const order of store.orders.values()) {
    const part = order.vendorOrders.find((entry) => entry.id === vendorOrderId);
    if (!part) continue;
    if (actor.role !== "admin" && store.vendors.get(part.vendorId)?.ownerId !== actor.id) {
      throw new ApiError(403, "FORBIDDEN", "This order belongs to another vendor.");
    }
    if (part.status === next) return part;
    const target = nextStatus(part.status);
    if (!target || target !== next) return conflict("Choose the next fulfillment status.");
    part.status = target;
    return part;
  }
  return missing("Vendor order not found.");
}
