"use client";

import { useMemo, useSyncExternalStore } from "react";
import { MAX_QUANTITY } from "./domain";
import type { CartLine, ProductView } from "./models";

const storageKey = "basketwise-cart";
const eventName = "basketwise:cart";
export const MAX_CART_LINES = 50;
let fallback = "[]";

function snapshot() {
  try { return localStorage.getItem(storageKey) ?? "[]"; } catch { return fallback; }
}

function subscribe(notify: () => void) {
  window.addEventListener(eventName, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(eventName, notify);
    window.removeEventListener("storage", notify);
  };
}

function parseCart(value: string): CartLine[] {
  try {
    const data: unknown = JSON.parse(value);
    if (!Array.isArray(data)) return [];
    const valid = data.filter((entry): entry is CartLine => entry && typeof entry.productId === "string" &&
      entry.productId.length > 0 && entry.productId.length <= 120 && Number.isInteger(entry.quantity) &&
      entry.quantity > 0 && entry.quantity <= MAX_QUANTITY);
    return [...new Map(valid.map((entry) => [entry.productId, { productId: entry.productId, quantity: entry.quantity }])).values()].slice(0, MAX_CART_LINES);
  } catch { return []; }
}

function save(cart: CartLine[]) {
  fallback = JSON.stringify(cart);
  try { localStorage.setItem(storageKey, fallback); } catch { /* The current tab can still use the cart. */ }
  window.dispatchEvent(new Event(eventName));
}

export function setCartQuantity(id: string, quantity: number) {
  const cart = parseCart(snapshot());
  const line = cart.find((entry) => entry.productId === id);
  if (quantity <= 0) save(cart.filter((entry) => entry.productId !== id));
  else if (line) {
    line.quantity = Math.min(MAX_QUANTITY, quantity);
    save(cart);
  } else if (cart.length < MAX_CART_LINES) {
    save([...cart, { productId: id, quantity: Math.min(MAX_QUANTITY, quantity) }]);
  }
}

export function addCartUnit(productId: string, stock: number) {
  const cart = parseCart(snapshot());
  const line = cart.find((entry) => entry.productId === productId);
  const quantity = line?.quantity ?? 0;
  if (quantity >= Math.min(stock, MAX_QUANTITY) || (!line && cart.length >= MAX_CART_LINES)) return;

  if (line) line.quantity += 1;
  else cart.push({ productId, quantity: 1 });
  save(cart);
  return quantity + 1;
}

export function reducePurchased(purchased: CartLine[]) {
  const quantities = new Map(purchased.map((entry) => [entry.productId, entry.quantity]));
  const remaining = parseCart(snapshot()).flatMap(({ productId, quantity }) => {
    const difference = quantity - (quantities.get(productId) ?? 0);
    return difference > 0 ? [{ productId, quantity: difference }] : [];
  });
  save(remaining);
}

export function useCart() {
  const value = useSyncExternalStore(subscribe, snapshot, () => "[]");
  return useMemo(() => parseCart(value), [value]);
}

export function cartDetails(cart: CartLine[], catalog: ProductView[]) {
  const products = new Map(catalog.map((product) => [product.id, product]));
  const items = cart.map((line) => ({ ...line, product: products.get(line.productId) }));
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const total = items.reduce<number | null>((sum, { product, quantity }) =>
    product && sum !== null ? sum + product.pricePaise * quantity : null, 0);
  return { items, count, total };
}
