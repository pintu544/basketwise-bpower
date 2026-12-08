"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart, setCartQuantity } from "../lib/cart";
import { useResource } from "../lib/client";
import { matchesSearch, MAX_QUANTITY } from "../lib/domain";
import { money } from "../lib/format";
import type { Category, ProductView } from "../lib/models";
import { ProductArt } from "./art";
import { LoadState, PageIntro } from "./common";
import { Icon } from "./icons";

export function AddProduct({ product }: { product: ProductView }) {
  const cart = useCart();
  const quantity = cart.find((line) => line.productId === product.id)?.quantity ?? 0;
  const limit = Math.min(product.stock, MAX_QUANTITY);
  const full = cart.length >= 50 && quantity === 0;
  return (
    <div className="add-product">
      <button type="button" className="button" onClick={() => setCartQuantity(product.id, quantity + 1)} disabled={quantity >= limit || full} aria-label={`Add ${product.name} to cart`}>
        {limit === 0 ? "Out of stock" : full ? "Cart is full" : quantity >= limit ? "Cart limit reached" : "Add to cart"}
      </button>
      {quantity > 0 && <Link className="in-cart" href="/cart" aria-live="polite">{quantity} in cart</Link>}
    </div>
  );
}

export function Marketplace() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const resource = useResource<{ products: ProductView[]; categories: Category[] }>("products");
  const products = resource.data?.products.filter((item) => (!category || item.categoryId === category) &&
    matchesSearch(`${item.name} ${item.description} ${item.vendorName} ${item.categoryName}`, search)) ?? [];
  return <section className="wrap content-page">
    <PageIntro title="Marketplace"><p>Shop groceries from local demo vendors.</p></PageIntro>
    <div className="market-controls">
      <div role="search" className="search-box"><Icon name="search" /><label htmlFor="market-search" className="sr-only">Search marketplace</label><input id="market-search" type="search" maxLength={120} placeholder="Search products or vendors…" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
      {resource.data && <label><span className="sr-only">Category</span><select aria-label="Category" value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All categories</option>{resource.data.categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
    </div>
    {!resource.data ? <LoadState {...resource} retry={resource.reload} /> :
      <>
        <p className="result-count" role="status">{products.length} {products.length === 1 ? "product" : "products"}</p>
        {products.length === 0 ? <div className="empty"><h3>No matching products</h3><button className="button secondary" onClick={() => { setSearch(""); setCategory(""); }}>Clear search and filters</button></div> :
          <div className="product-grid">
            {products.map((product) => <article key={product.id} className="product-card market-card">
              <ProductArt name={product.name} kind={product.art} />
              <div className="product-content">
                <h2><Link href={`/product/${product.id}`}>{product.name}</Link></h2>
                <p className="muted pack-size">{product.pack} · {product.vendorName}</p>
                <p className="market-price">{money(product.pricePaise)}</p>
                <AddProduct product={product} />
              </div>
            </article>)}
          </div>}
      </>}
  </section>;
}

export function ProductDetail({ id }: { id: string }) {
  const resource = useResource<{ product: ProductView }>(`products/${encodeURIComponent(id)}`);
  const product = resource.data?.product;
  return <section className="wrap content-page">
    <Link className="back-link" href="/marketplace">← Marketplace</Link>
    {!product ? <LoadState {...resource} retry={resource.reload} /> :
      <div className="detail-grid">
        <ProductArt kind={product.art} name={product.name} />
        <div className="detail-copy">
          <PageIntro title={product.name}><p>{product.pack} · {product.categoryName}</p></PageIntro>
          <p>{product.description}</p>
          <p className="muted">Sold by {product.vendorName}</p>
          <p className="market-price">{money(product.pricePaise)}</p>
          <p className={product.stock ? "stock" : "unavailable"}>{product.stock ? `${product.stock} in stock` : "Out of stock"}</p>
          <AddProduct product={product} />
        </div>
      </div>}
  </section>;
}
