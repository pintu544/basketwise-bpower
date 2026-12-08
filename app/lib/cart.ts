"use client";

import { useMemo, useSyncExternalStore } from "react";
import { MAX_QUANTITY } from "./domain";
import type { CartLine } from "./models";

const storageKey = "basketwise-cart";
const eventName = "basketwise:cart";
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
    return [...new Map(valid.map((entry) => [entry.productId, { productId: entry.productId, quantity: entry.quantity }])).values()].slice(0, 50);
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
  } else if (cart.length < 50) {
    save([...cart, { productId: id, quantity: Math.min(MAX_QUANTITY, quantity) }]);
  }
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
