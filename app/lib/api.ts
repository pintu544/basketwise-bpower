import { randomUUID } from "node:crypto";
import { MockAdapter } from "./adapters/mock-adapter";
import type { Platform } from "./adapters/types";
import { accountResponse, readAccount, requireRole } from "./auth";
import { compareProducts, DEFAULT_COMMISSION_BPS, orderStatuses, type ComparisonSort } from "./domain";
import { ApiError, conflict, invalid, missing } from "./http";
import { catalog, checkout, fulfill, managedProduct, ordersFor, productDetail, productFields, vendorOrdersFor } from "./marketplace";
import type { Product } from "./models";
import { checkPassword, hashPassword, publicAccount, store, viewProduct } from "./store";
import { body, choice, integer, string } from "./validation";

type Handler = (request: Request, id: string, query: URLSearchParams) => unknown | Promise<unknown>;
type Route = Partial<Record<"GET" | "POST" | "PATCH" | "DELETE", Handler>>;
const adapter = new MockAdapter();

function created(value: unknown) {
  return Response.json(value, { status: 201, headers: { "Cache-Control": "no-store" } });
}

function ownerVendor(ownerId: string) {
  const vendor = [...store.vendors.values()].find((entry) => entry.ownerId === ownerId);
  if (!vendor) return missing("Vendor profile not found.");
  return vendor;
}

async function comparison(_request: Request, _id: string, query: URLSearchParams) {
  const platform = query.get("platform");
  const sort = query.get("sort");
  const inStock = query.get("inStock");
  const q = query.get("q") ?? "";
  if (platform && platform !== "blinkit" && platform !== "zepto") invalid("Choose Blinkit or Zepto.");
  if (sort && !["default", "price", "discount"].includes(sort)) invalid("Choose a supported sort order.");
  if (inStock && !["true", "false"].includes(inStock)) invalid("inStock must be true or false.");
  if (q.length > 120) invalid("Search must be 120 characters or fewer.");
  return {
    source: "mock",
    products: compareProducts(await adapter.list(), {
      q, platform: (platform || undefined) as Platform | undefined, inStock: inStock === "true",
      sort: (sort || undefined) as ComparisonSort | undefined, category: query.get("category") || undefined
    })
  };
}

async function login(request: Request) {
  const data = await body(request);
  const email = string(data.email, "Email", 3, 120).toLowerCase();
  const password = string(data.password, "Password", 1, 120);
  const user = [...store.users.values()].find((entry) => entry.email === email);
  if (!checkPassword(password, user?.passwordHash || store.demoHash) || !user?.passwordHash) {
    throw new ApiError(401, "INVALID_CREDENTIALS", "The email or password is incorrect.");
  }
  return accountResponse(request, publicAccount(user));
}

async function registerVendor(request: Request) {
  const data = await body(request);
  const email = string(data.email, "Email", 3, 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) invalid("Enter a valid business email.");
  if ([...store.users.values()].some((account) => account.email === email)) conflict("This email already has an account.");
  const name = string(data.name, "Business name", 2, 80);
  const description = string(data.description, "Business description", 2, 500);
  const password = string(data.password, "Password", 8, 120);
  const user = { id: randomUUID(), email, name, role: "vendor" as const, passwordHash: hashPassword(password) };
  const id = randomUUID();
  store.users.set(user.id, user);
  store.vendors.set(id, { id, ownerId: user.id, name, description, status: "pending", commissionBps: DEFAULT_COMMISSION_BPS });
  return accountResponse(request, publicAccount(user), 201);
}

async function createProduct(request: Request) {
  const actor = requireRole(request, "vendor", "admin");
  const data = await body(request);
  const vendor = actor.role === "vendor" ? ownerVendor(actor.id) : store.vendors.get(string(data.vendorId, "Vendor", 1, 120));
  if (!vendor) return missing("Vendor not found.");
  if (vendor.status !== "approved") throw new ApiError(403, "FORBIDDEN", "Vendor approval is required to create products.");
  const fields = productFields(data);
  const id = randomUUID();
  const product: Product = { id, vendorId: vendor.id, art: "generic", archived: false, ...fields };
  store.products.set(id, product);
  return created({ product: viewProduct(product) });
}

function categoryName(input: unknown, except?: string) {
  const name = string(input, "Category name", 2, 60);
  if ([...store.categories.values()].some((category) => category.id !== except && category.name.toLowerCase() === name.toLowerCase())) {
    conflict("A category with that name already exists.");
  }
  return name;
}

const routes: Record<string, Route> = {
  compare: { GET: comparison },
  "auth/me": { GET: (request) => ({ user: readAccount(request) }) },
  "auth/login": { POST: login },
  "auth/logout": { POST: (request) => accountResponse(request, null) },
  products: { GET: (_request, _id, query) => catalog(query), POST: createProduct },
  "products/:id": {
    GET: (_request, id) => ({ product: productDetail(id) }),
    PATCH: async (request, id) => {
      const actor = requireRole(request, "vendor", "admin");
      const data = await body(request);
      const previous = managedProduct(actor, id);
      if (data.stock !== undefined && data.expectedStock !== undefined &&
          integer(data.expectedStock, "Expected stock", 0, 100_000) !== previous.stock) {
        return conflict("Stock changed. Reopen the product to review the current quantity before updating it.");
      }
      const product = { ...previous, ...productFields(data, previous) };
      store.products.set(id, product);
      return { product: viewProduct(product) };
    },
    DELETE: (request, id) => {
      const actor = requireRole(request, "vendor", "admin");
      managedProduct(actor, id).archived = true;
      return { archived: true };
    }
  },
  categories: { GET: () => ({ categories: [...store.categories.values()] }) },
  vendors: {
    GET: () => ({
      vendors: [...store.vendors.values()].filter((vendor) => vendor.status === "approved")
        .map(({ id, name, description }) => ({ id, name, description }))
    }),
    POST: registerVendor
  },
  "vendors/me": {
    GET: (request) => {
      const actor = requireRole(request, "vendor");
      const vendor = ownerVendor(actor.id);
      return {
        vendor,
        categories: [...store.categories.values()],
        products: [...store.products.values()].filter((product) => product.vendorId === vendor.id && !product.archived).map(viewProduct),
        orders: vendorOrdersFor(vendor.id)
      };
    }
  },
  orders: {
    GET: (request) => {
      const actor = requireRole(request, "customer", "vendor", "admin");
      // The Orders tab is shown to every role. Vendors get their own
      // fulfillment sub-orders here instead of a 403; full parent orders
      // (with other vendors' parts) stay customer/admin only.
      if (actor.role === "vendor") {
        return { orders: [], vendorOrders: vendorOrdersFor(ownerVendor(actor.id).id) };
      }
      return { orders: ordersFor(actor) };
    },
    POST: async (request) => {
      const actor = requireRole(request, "customer");
      const result = checkout(actor, await body(request), request.headers.get("idempotency-key"));
      return result.created ? created({ order: result.order }) : { order: result.order };
    }
  },
  "orders/:id": {
    GET: (request, id) => {
      const actor = requireRole(request, "customer", "admin");
      const order = store.orders.get(id);
      if (!order) return missing("Order not found.");
      if (actor.role !== "admin" && order.customerId !== actor.id) throw new ApiError(403, "FORBIDDEN", "This order belongs to another customer.");
      return { order };
    }
  },
  "vendor-orders/:id": {
    PATCH: async (request, id) => {
      const actor = requireRole(request, "vendor", "admin");
      const data = await body(request);
      return { vendorOrder: fulfill(actor, id, choice(data.status, "Status", orderStatuses)) };
    }
  },
  "admin/vendors": {
    GET: (request) => {
      requireRole(request, "admin");
      return { vendors: [...store.vendors.values()] };
    }
  },
  "admin/vendors/:id": {
    PATCH: async (request, id) => {
      requireRole(request, "admin");
      const data = await body(request);
      const vendor = store.vendors.get(id);
      if (!vendor) return missing("Vendor not found.");
      const status = data.status === undefined ? vendor.status : choice(data.status, "Status", ["approved", "rejected"]);
      const commissionBps = data.commissionBps === undefined ? vendor.commissionBps : integer(data.commissionBps, "Commission in basis points", 0, 10_000);
      Object.assign(vendor, { status, commissionBps });
      return { vendor };
    }
  },
  "admin/products": {
    GET: (request) => {
      requireRole(request, "admin");
      return { products: [...store.products.values()].filter((product) => !product.archived).map(viewProduct) };
    }
  },
  "admin/categories": {
    POST: async (request) => {
      requireRole(request, "admin");
      const data = await body(request);
      const category = { id: randomUUID(), name: categoryName(data.name) };
      store.categories.set(category.id, category);
      return created({ category });
    }
  },
  "admin/categories/:id": {
    PATCH: async (request, id) => {
      requireRole(request, "admin");
      const data = await body(request);
      const category = store.categories.get(id);
      if (!category) return missing("Category not found.");
      category.name = categoryName(data.name, id);
      return { category };
    },
    DELETE: (request, id) => {
      requireRole(request, "admin");
      if (!store.categories.has(id)) return missing("Category not found.");
      if ([...store.products.values()].some((product) => product.categoryId === id && !product.archived)) {
        return conflict("Move or archive products in this category before removing it.");
      }
      store.categories.delete(id);
      return { deleted: true };
    }
  },
  "admin/orders": {
    GET: (request) => ({ orders: ordersFor(requireRole(request, "admin")) })
  }
};

export function dispatch(request: Request, path: string[]) {
  const exact = path.join("/");
  const wildcard = [...path.slice(0, -1), ":id"].join("/");
  const route = Object.hasOwn(routes, exact) ? routes[exact] : Object.hasOwn(routes, wildcard) ? routes[wildcard] : undefined;
  if (!route || path.at(-1) === ":id") return missing("API endpoint not found.");
  const allow = [...Object.keys(route), ...(route.GET ? ["HEAD"] : []), "OPTIONS"].join(", ");
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { Allow: allow } });
  const method = request.method === "HEAD" ? "GET" : request.method;
  const handler = route[method as keyof Route];
  if (!handler) {
    return Response.json({ error: { code: "METHOD_NOT_ALLOWED", message: "This endpoint does not support that method." } }, {
      status: 405, headers: { Allow: allow, "Cache-Control": "no-store" }
    });
  }
  const url = new URL(request.url);
  if (method !== "GET") {
    const origin = request.headers.get("origin");
    const host = request.headers.get("host") ?? url.host;
    if (request.headers.get("sec-fetch-site") === "cross-site" || (origin && origin !== `https://${host}` && origin !== `http://${host}`)) {
      throw new ApiError(403, "FORBIDDEN", "Cross-site requests are not allowed.");
    }
  }
  return handler(request, path[path.length - 1], url.searchParams);
}
