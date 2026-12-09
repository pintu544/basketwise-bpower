import { beforeAll, describe, expect, it } from "vitest";
import { dispatch } from "../lib/api";
import { canManageProduct, commissionFor, hasRole, nextStatus, splitOrder } from "../lib/domain";
import { respond } from "../lib/http";
import type { Account, Order, Vendor } from "../lib/models";

const origin = "http://localhost:3000";
async function call(path: string, method = "GET", data?: unknown, cookie?: string, key?: string) {
  const headers = new Headers({ "Content-Type": "application/json" });
  if (cookie) headers.set("Cookie", cookie);
  if (key) headers.set("Idempotency-Key", key);
  const url = new URL(`/api/${path}`, origin);
  const request = new Request(url, { method, headers, body: data === undefined ? undefined : JSON.stringify(data) });
  return respond(() => dispatch(request, url.pathname.split("/").filter(Boolean).slice(1)));
}

async function signIn(email: string) {
  const response = await call("auth/login", "POST", { email, password: "demo123" });
  expect(response.status).toBe(200);
  expect(response.headers.get("set-cookie")).toContain("HttpOnly");
  return response.headers.get("set-cookie")!.split(";")[0];
}

const green: Vendor = { id: "v1", ownerId: "owner", name: "Green", description: "", status: "approved", commissionBps: 1000 };
const grain: Vendor = { ...green, id: "v2", ownerId: "other", name: "Grain", commissionBps: 1250 };

describe("pure marketplace logic", () => {
  it("splits products by vendor and rounds commission once per subtotal", () => {
    const item = { productId: "a", vendorId: "v1", name: "Milk", pack: "500 ml", quantity: 1, unitPricePaise: 104, totalPaise: 104 };
    const vendors = new Map([["v1", green], ["v2", grain]]);
    let id = 0;
    const result = splitOrder([item, { ...item, productId: "b" }, { ...item, vendorId: "v2", productId: "c" }], vendors, "order", () => String(++id));
    expect(result.map(({ subtotalPaise, commissionPaise, payoutPaise }) => [subtotalPaise, commissionPaise, payoutPaise]))
      .toEqual([[208, 21, 187], [104, 13, 91]]);
    expect(commissionFor(5, 1000)).toBe(1);
    expect(commissionFor(100, 0)).toBe(0);
  });

  it("checks role, ownership, approval and fulfillment progression", () => {
    expect(hasRole({ role: "customer" }, ["admin"])).toBe(false);
    expect(hasRole(null, ["vendor"])).toBe(false);
    expect(canManageProduct({ id: "owner", role: "vendor" }, green)).toBe(true);
    expect(canManageProduct({ id: "other", role: "vendor" }, green)).toBe(false);
    expect(canManageProduct({ id: "owner", role: "vendor" }, { ...green, status: "pending" })).toBe(false);
    expect(nextStatus("packed")).toBe("delivered");
    expect(nextStatus("delivered")).toBeUndefined();
  });
});

describe("marketplace REST contract", () => {
  let customer: string;
  let vendor: string;
  let admin: string;
  let order: Order;

  beforeAll(async () => {
    [customer, vendor, admin] = await Promise.all(["customer@demo", "vendor@demo", "admin@demo"].map(signIn));
  });

  it("enforces HTTP authentication, authorization, and product ownership", async () => {
    expect((await call("admin/vendors")).status).toBe(401);
    const forbidden = await call("admin/vendors", "GET", undefined, customer);
    expect(forbidden.status).toBe(403);
    expect(await forbidden.json()).toMatchObject({ error: { code: "FORBIDDEN" } });
    expect((await call("products/basmati-rice", "PATCH", { stock: 1 }, vendor)).status).toBe(403);
    expect((await call("products/whole-milk", "PATCH", { stock: 40 }, vendor)).status).toBe(200);
    expect((await call("orders", "POST", {}, vendor)).status).toBe(403);
    expect((await call("compare", "POST", {})).status).toBe(405);
  });

  it("rejects an inventory edit made against an obsolete stock count", async () => {
    const current = await call("products/whole-milk").then((response) => response.json());
    expect((await call("products/whole-milk", "PATCH", { stock: null }, vendor)).status).toBe(400);
    const stale = await call("products/whole-milk", "PATCH", { stock: 2, expectedStock: current.product.stock + 1 }, vendor);
    expect(stale.status).toBe(409);
    expect((await call("products/whole-milk", "PATCH", { description: "Fresh milk for the demo" }, vendor)).status).toBe(200);
    const after = await call("products/whole-milk").then((response) => response.json());
    expect(after.product.stock).toBe(current.product.stock);
  });

  it("checks out across vendors, replays an identical request, and rejects a changed replay", async () => {
    const items = [{ productId: "whole-milk", quantity: 2 }, { productId: "basmati-rice", quantity: 1 }];
    const data = { items, address: "12 Demo Lane, Mumbai 400001" };
    const before = await call("products/whole-milk").then((response) => response.json());
    const response = await call("orders", "POST", data, customer, "test-order-1");
    expect(response.status).toBe(201);
    order = (await response.json()).order;
    expect(order.totalPaise).toBe(24100);
    expect(order.vendorOrders.map((part) => part.commissionPaise)).toEqual([2113, 720]);
    const replay = await call("orders", "POST", { ...data, items: [...items].reverse() }, customer, "test-order-1");
    expect(replay.status).toBe(200);
    expect((await replay.json()).order.id).toBe(order.id);
    expect((await call("orders", "POST", { ...data, address: "99 Changed Street" }, customer, "test-order-1")).status).toBe(409);
    const after = await call("products/whole-milk").then((result) => result.json());
    expect(after.product.stock).toBe(before.product.stock - 2);
    expect((await call(`orders/${order.id}`, "GET", undefined, admin)).status).toBe(200);
  });

  it("lets a vendor open the orders list and see only their own sub-orders", async () => {
    // Regression: the header Orders tab calls GET /api/orders for every role.
    // Vendors could see orders in their dashboard but got 403 here.
    const response = await call("orders", "GET", undefined, vendor);
    expect(response.status).toBe(200);
    const data = await response.json();
    expect(data.orders).toEqual([]);
    expect(data.vendorOrders).toHaveLength(1);
    expect(data.vendorOrders[0]).toMatchObject({ orderId: order.id, vendorId: "green-basket" });
    // Repeat visits (clicking the tab again) keep working with the same session.
    expect((await call("orders", "GET", undefined, vendor)).status).toBe(200);
    expect((await call("orders")).status).toBe(401);
  });

  it("rejects a stale displayed total and accepts the reviewed total", async () => {
    const items = [{ productId: "whole-milk", quantity: 1 }];
    const data = { items, address: "12 Demo Lane, Mumbai 400001" };
    expect((await call("orders", "POST", { ...data, expectedTotalPaise: 3500 }, customer, "review-price")).status).toBe(409);
    expect((await call("orders", "POST", { ...data, expectedTotalPaise: 3600 }, customer, "review-price")).status).toBe(201);
  });

  it("does not mutate inventory if any line is unavailable", async () => {
    const before = await call("products/whole-milk").then((response) => response.json());
    const bad = await call("orders", "POST", {
      items: [{ productId: "whole-milk", quantity: 1 }, { productId: "no-such-item", quantity: 1 }],
      address: "12 Demo Lane, Mumbai 400001"
    }, customer);
    expect(bad.status).toBe(409);
    const after = await call("products/whole-milk").then((response) => response.json());
    expect(after.product.stock).toBe(before.product.stock);
  });

  it("approves applicants, checks fulfillment ownership, and keeps historical commissions", async () => {
    const applicant = await call("vendors", "POST", { name: "Test Farm", description: "Fresh seasonal groceries.", email: "farm@example.test", password: "demo-password" });
    expect(applicant.status).toBe(201);
    const { user }: { user: Account } = await applicant.json();
    const applicantCookie = applicant.headers.get("set-cookie")!.split(";")[0];
    const profile = await call("vendors/me", "GET", undefined, applicantCookie).then((response) => response.json());
    expect(profile.vendor.status).toBe("pending");
    const input = { name: "Test Product", categoryId: "pantry", pack: "1 kg", description: "Test grocery", pricePaise: 2000, stock: 3 };
    expect((await call("products", "POST", input, applicantCookie)).status).toBe(403);
    expect((await call(`admin/vendors/${profile.vendor.id}`, "PATCH", { status: "approved", commissionBps: 900 }, admin)).status).toBe(200);
    const created = await call("products", "POST", input, applicantCookie);
    expect(created.status).toBe(201);
    const { product } = await created.json();
    expect(user.role).toBe("vendor");
    expect((await call(`products/${product.id}`, "DELETE", undefined, vendor)).status).toBe(403);
    expect((await call(`products/${product.id}`, "DELETE", undefined, applicantCookie)).status).toBe(200);
    expect((await call(`products/${product.id}`)).status).toBe(404);
    const own = order.vendorOrders.find((part) => part.vendorId === "green-basket")!;
    const other = order.vendorOrders.find((part) => part.vendorId !== "green-basket")!;
    expect((await call(`vendor-orders/${other.id}`, "PATCH", { status: "confirmed" }, vendor)).status).toBe(403);
    expect((await call(`vendor-orders/${own.id}`, "PATCH", { status: "delivered" }, vendor)).status).toBe(409);
    expect((await call(`vendor-orders/${own.id}`, "PATCH", { status: "confirmed" }, vendor)).status).toBe(200);
    await call("admin/vendors/green-basket", "PATCH", { commissionBps: 2500 }, admin);
    const history = await call(`orders/${order.id}`, "GET", undefined, customer).then((response) => response.json());
    expect(history.order.vendorOrders.find((part: { id: string }) => part.id === own.id).commissionBps).toBe(1000);
  });
});
