"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { reducePurchased, setCartQuantity, useCart } from "../lib/cart";
import { errorMessage, RequestError, send, useResource } from "../lib/client";
import { MAX_QUANTITY } from "../lib/domain";
import { money } from "../lib/format";
import type { Account, CartLine, Order, ProductView } from "../lib/models";
import { Feedback, Field, LoadState, PageIntro } from "./common";
import { ProductArt } from "./art";

type CheckoutAttempt = { items: CartLine[]; address: string; expectedTotalPaise: number; key: string };

export function ShoppingCart({ checkout = false }: { checkout?: boolean }) {
  const cart = useCart();
  const router = useRouter();
  const catalog = useResource<{ products: ProductView[] }>("products");
  const session = useResource<{ user: Account | null }>("auth/me");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [retry, setRetry] = useState<CheckoutAttempt>();
  const products = new Map(catalog.data?.products.map((product) => [product.id, product]));
  const items = cart.map((line) => ({ ...line, product: products.get(line.productId) }));
  const total = items.reduce((sum, { product, quantity }) => sum + (product?.pricePaise ?? 0) * quantity, 0);
  const blocked = items.some(({ product, quantity }) => !product || quantity > product.stock);
  const vendors = new Set(items.flatMap(({ product }) => product ? [product.vendorId] : []));
  const customer = session.data?.user?.role === "customer";

  async function submit({ key, ...payload }: CheckoutAttempt) {
    setPending(true);
    setError("");
    try {
      const { order } = await send<{ order: Order }>("orders", "POST", payload, { "Idempotency-Key": key });
      reducePurchased(payload.items);
      setRetry(undefined);
      router.replace(`/orders/${order.id}`);
    } catch (reason) {
      if (reason instanceof RequestError && reason.status >= 400 && reason.status < 500) {
        setError(errorMessage(reason));
        setRetry(undefined);
        catalog.reload();
      } else {
        setRetry({ key, ...payload });
        setError("We couldn't confirm your order. Retry the same checkout to check its status.");
      }
    } finally { setPending(false); }
  }

  function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!customer || blocked || !cart.length || pending || retry) return;
    const address = String(new FormData(event.currentTarget).get("address") ?? "").trim();
    void submit({ items: cart, address, expectedTotalPaise: total, key: globalThis.crypto.randomUUID() });
  }

  return <section className="wrap content-page">
    {checkout && <Link href="/cart" className="back-link">← Cart</Link>}
    <PageIntro title={checkout ? "Checkout" : "Your cart"} />
    {!cart.length && !retry ? <div className="empty stack"><h2>Your cart is empty</h2><Link className="button" href="/marketplace">Shop the marketplace</Link></div> :
      !catalog.data ? <LoadState {...catalog} retry={catalog.reload} /> :
      <div className="checkout-grid">
        <div className="panel">
          <h2>{checkout ? "Items in your order" : "Items"}</h2>
          <ul className="cart-list">
            {items.map(({ product, productId, quantity }) => <li key={productId} className="cart-row">
              <ProductArt name={product?.name ?? "Unavailable item"} kind={product?.art ?? "generic"} />
              <div>
                <h3>{product ? <Link href={`/product/${product.id}`}>{product.name}</Link> : "Unavailable item"}</h3>
                {product && <p className="muted">{product.pack} · {product.vendorName}</p>}
                {!product || quantity > product.stock ? <p className="unavailable">{product ? `${product.stock} available` : "This product is no longer listed."}</p> : null}
              </div>
              {!checkout ? <div className="quantity">
                <button type="button" className="button secondary" aria-label={`Decrease ${product?.name ?? "item"} quantity`} disabled={quantity <= 1} onClick={() => setCartQuantity(productId, quantity - 1)}>−</button>
                <span aria-label="Quantity">{quantity}</span>
                <button type="button" className="button secondary" aria-label={`Increase ${product?.name ?? "item"} quantity`} disabled={!product || quantity >= Math.min(product.stock, MAX_QUANTITY)} onClick={() => setCartQuantity(productId, quantity + 1)}>+</button>
                <button type="button" className="plain-button" aria-label={`Remove ${product?.name ?? "unavailable item"}`} onClick={() => setCartQuantity(productId, 0)}>Remove</button>
              </div> : <span>Qty {quantity}</span>}
              <strong>{product ? money(product.pricePaise * quantity) : "—"}</strong>
            </li>)}
          </ul>
        </div>
        <aside className="panel stack summary">
          <h2>Order summary</h2>
          <p>{vendors.size} {vendors.size === 1 ? "vendor" : "vendors"} · {cart.reduce((sum, line) => sum + line.quantity, 0)} items</p>
          <div className="summary-total"><span>Total</span><strong>{money(total)}</strong></div>
          {blocked && !retry && <p role="alert" className="feedback error">Update unavailable quantities before checking out.</p>}
          {!checkout && !blocked && <Link href="/checkout" className="button">Continue to checkout</Link>}
          {checkout && !session.data && <LoadState {...session} retry={session.reload} />}
          {checkout && session.data && !customer && <div className="stack"><p>Sign in with a customer account to place an order.</p><Link href="/login?next=%2Fcheckout" className="button">Open account</Link></div>}
          {checkout && customer && <form className="stack" method="post" onSubmit={placeOrder}>
            <Field label="Demo delivery address"><textarea name="address" required minLength={8} maxLength={300} rows={3} placeholder="12 Demo Lane, Mumbai 400001" disabled={pending || Boolean(retry)} /></Field>
            <p className="muted">Use a sample address. Payment is simulated.</p>
            <Feedback error={error} />
            {retry ? <button className="button" type="button" disabled={pending} onClick={() => submit(retry)}>{pending ? "Checking order…" : "Retry checkout"}</button> :
              <button className="button" type="submit" disabled={blocked || pending}>{pending ? "Placing order…" : "Place demo order"}</button>}
          </form>}
        </aside>
      </div>}
  </section>;
}
