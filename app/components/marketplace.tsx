"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { addCartUnit, cartDetails, MAX_CART_LINES, useCart } from "../lib/cart";
import { useResource } from "../lib/client";
import { matchesSearch, MAX_QUANTITY } from "../lib/domain";
import { money } from "../lib/format";
import type { CartLine, Category, ProductView } from "../lib/models";
import { ProductArt } from "./art";
import { LoadState, PageIntro } from "./common";
import { Icon } from "./icons";

function AddProduct({ product, cart, onAdded }: { product: ProductView; cart: CartLine[]; onAdded: (message: string) => void }) {
  const [addedQuantity, setAddedQuantity] = useState<number>();
  const quantity = cart.find((line) => line.productId === product.id)?.quantity ?? 0;
  const limit = Math.min(product.stock, MAX_QUANTITY);
  const full = cart.length >= MAX_CART_LINES && quantity === 0;
  const added = quantity > 0 && quantity === addedQuantity;
  const lowStock = product.stock > 0 && product.stock <= 5;
  const label = limit === 0 ? "Out of stock" :
    full ? "Cart is full" :
    quantity >= limit ? (product.stock <= MAX_QUANTITY ? "Stock limit reached" : "Cart limit reached") :
    "Add to cart";

  useEffect(() => {
    if (addedQuantity === undefined) return;
    const timer = setTimeout(() => setAddedQuantity(undefined), 1500);
    return () => clearTimeout(timer);
  }, [addedQuantity]);

  function add() {
    const next = addCartUnit(product.id, product.stock);
    if (next === undefined) return;
    setAddedQuantity(next);
    onAdded(`Added ${product.name} to cart. ${next} in cart.`);
  }

  return (
    <div className="market-purchase">
      <div className="market-buy">
        <p className="market-price">{money(product.pricePaise)}</p>
        <button
          type="button"
          className={`button${added ? " just-added" : ""}`}
          onClick={add}
          disabled={quantity >= limit || full}
          aria-label={added ? `Added. ${label} · ${product.name}` : `${label} · ${product.name}`}
        >
          {added ? <><Icon name="check" size={16} /> Added</> : label}
        </button>
      </div>
      {(lowStock || quantity > 0) && <div className="market-availability">
        {lowStock && <p className="stock-low">Only {product.stock} left</p>}
        {quantity > 0 && <Link className="in-cart" href="/cart">{quantity} in cart</Link>}
      </div>}
    </div>
  );
}

function MobileCartBar({ cart, products, loading }: { cart: CartLine[]; products?: ProductView[]; loading: boolean }) {
  const { count, total } = cartDetails(cart, products ?? []);
  return (
    <Link className="mobile-cart-bar" href="/cart">
      <span>View cart <Icon name="arrow" size={17} /></span>
      <span className="cart-bar-details">
        {count} {count === 1 ? "item" : "items"} <span aria-hidden="true">·</span>{" "}
        <strong>{loading ? "Loading total…" : total === null ? "Total unavailable" : money(total)}</strong>
      </span>
    </Link>
  );
}

function DetailCartBar({ cart }: { cart: CartLine[] }) {
  const catalog = useResource<{ products: ProductView[] }>("products");
  return <MobileCartBar cart={cart} products={catalog.data?.products} loading={!catalog.data && !catalog.error} />;
}

export function Marketplace() {
  const cart = useCart();
  const searchInput = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [announcement, announce] = useState("");
  const resource = useResource<{ products: ProductView[]; categories: Category[] }>("products");
  const products = resource.data?.products.filter((item) => (!category || item.categoryId === category) &&
    matchesSearch(`${item.name} ${item.description} ${item.vendorName} ${item.categoryName}`, search)) ?? [];
  return <section className="wrap content-page">
    <PageIntro title="Marketplace"><p>Shop groceries from local demo vendors.</p></PageIntro>
    <div className="market-controls">
      <div role="search" aria-label="Marketplace" className="search-box"><Icon name="search" /><label htmlFor="market-search" className="sr-only">Search marketplace</label><input ref={searchInput} id="market-search" name="q" type="search" inputMode="search" autoComplete="off" maxLength={120} placeholder="Search products or vendors…" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
      {resource.data && <label><span className="sr-only">Category</span><select name="category" value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All categories</option>{resource.data.categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
    </div>
    <p className="sr-only" role="status">{announcement}</p>
    {cart.length > 0 && <MobileCartBar cart={cart} products={resource.data?.products} loading={!resource.data && !resource.error} />}
    {!resource.data ? <LoadState {...resource} retry={resource.reload} /> :
      <>
        <p className="result-count market-results" role="status">{products.length} {products.length === 1 ? "product" : "products"}</p>
        {products.length === 0 ? <div className="empty"><h2>No matching products</h2><p className="muted">Try another product, seller or category.</p><button type="button" className="button secondary" onClick={() => { setSearch(""); setCategory(""); searchInput.current?.focus(); }}>Clear search and filters</button></div> :
          <div className="product-grid">
            {products.map((product) => <article key={product.id} className="product-card market-card">
              <ProductArt name={product.name} kind={product.art} />
              <div className="product-content">
                <h2><Link href={`/product/${product.id}`}>{product.name}</Link></h2>
                <p className="seller-name">{product.vendorName}</p>
                <p className="muted pack-size">{product.pack}</p>
                <AddProduct product={product} cart={cart} onAdded={announce} />
              </div>
            </article>)}
          </div>}
      </>}
  </section>;
}

export function ProductDetail({ id }: { id: string }) {
  const cart = useCart();
  const [announcement, announce] = useState("");
  const resource = useResource<{ product: ProductView }>(`products/${encodeURIComponent(id)}`);
  const product = resource.data?.product.id === id ? resource.data.product : undefined;
  return <section className="wrap content-page">
    <Link className="back-link" href="/marketplace">← Marketplace</Link>
    <p className="sr-only" role="status">{announcement}</p>
    {cart.length > 0 && <DetailCartBar cart={cart} />}
    {!product ? <LoadState {...resource} retry={resource.reload} /> :
      <div className="detail-grid">
        <ProductArt kind={product.art} name={product.name} />
        <div className="detail-copy">
          <PageIntro title={product.name}>
            <p className="seller-name">{product.vendorName}</p>
            <p>{product.pack} · {product.categoryName}</p>
          </PageIntro>
          <p>{product.description}</p>
          <AddProduct key={product.id} product={product} cart={cart} onAdded={announce} />
        </div>
      </div>}
  </section>;
}
