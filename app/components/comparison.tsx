"use client";

import Link from "next/link";
import { useState } from "react";
import { ProductArt } from "./art";
import { Icon } from "./icons";
import { platformNames, type ComparisonProduct, type Platform } from "../lib/adapters/types";
import { compareProducts, discountPercent, type ComparisonSort } from "../lib/domain";
import { displayDate, money } from "../lib/format";

export function Comparison({ products }: { products: ComparisonProduct[] }) {
  const [q, setQ] = useState("");
  const [platform, setPlatform] = useState<Platform | "">("");
  const [category, setCategory] = useState("");
  const [inStock, setInStock] = useState(false);
  const [sort, setSort] = useState<ComparisonSort>("default");
  const result = compareProducts(products, { q, platform: platform || undefined, category, inStock, sort });
  const categories = Array.from(new Set(products.map((product) => product.category)));

  function clearFilters() {
    setQ("");
    setPlatform("");
    setCategory("");
    setInStock(false);
    setSort("default");
  }

  return (
    <>
      <section className="hero wrap">
        <div className="hero-copy">
          <h1>Compare grocery prices<span>.</span></h1>
          <p>Find the lowest available price for everyday essentials on Blinkit and Zepto.</p>
          <div className="search-box" role="search">
            <Icon name="search" />
            <label className="sr-only" htmlFor="compare-search">Search groceries</label>
            <input id="compare-search" type="search" maxLength={120} placeholder="Search milk, atta, noodles…" value={q} onChange={(event) => setQ(event.target.value)} />
          </div>
        </div>
        <div className="hero-aside">
          <div className="hero-platforms" aria-label="Compared platforms">
            <span className="platform blinkit">Blinkit</span><Icon name="compare" size={25} /><span className="platform zepto">Zepto</span>
          </div>
          <Link href="/marketplace">Explore the marketplace <Icon name="arrow" size={17} /></Link>
        </div>
      </section>
      <section className="wrap catalog" aria-labelledby="comparison-heading">
        <div className="section-heading">
          <h2 id="comparison-heading">Price comparison</h2>
          <span className="snapshot"><span /> Mock data</span>
        </div>
        <div className="filter-bar">
          <div className="segmented" role="group" aria-label="Category">
            {[["", "All groceries"], ...categories.map((label) => [label, label])].map(([value, label]) =>
              <button type="button" key={value} aria-pressed={category === value} onClick={() => setCategory(value)}>{label}</button>
            )}
          </div>
          <div className="filter-controls">
            <label className="check-label"><input type="checkbox" checked={inStock} onChange={(event) => setInStock(event.target.checked)} /> In stock only</label>
            <label><span className="sr-only">Platform</span><select aria-label="Platform" value={platform} onChange={(event) => setPlatform(event.target.value as Platform | "")}><option value="">All platforms</option><option value="blinkit">Blinkit</option><option value="zepto">Zepto</option></select></label>
            <label><span className="sr-only">Sort</span><select aria-label="Sort" value={sort} onChange={(event) => setSort(event.target.value as ComparisonSort)}><option value="default">Sort by relevance</option><option value="price">Price low to high</option><option value="discount">Highest discount</option></select></label>
          </div>
        </div>
        <p className="result-count" role="status">{result.length} {result.length === 1 ? "product" : "products"}</p>
        {result.length === 0 ? <div className="empty"><h3>No matching groceries</h3><button className="button secondary" onClick={clearFilters}>Clear search and filters</button></div> :
          <div className="product-grid">
            {result.map((product) => (
              <article className="product-card comparison-card" key={product.id}>
                <ProductArt kind={product.id} name={product.name} />
                <div className="product-content">
                  <h3>{product.name}</h3><p className="muted pack-size">{product.pack} · {product.category}</p>
                  <div className="offers">
                    {product.offers.map((offer) => {
                      const lowest = offer.inStock && offer.price === product.lowestPrice;
                      return (
                        <div className={`offer${lowest ? " lowest" : ""}`} key={offer.platform}>
                          <div className="offer-top"><span className={`platform ${offer.platform}`}>{platformNames[offer.platform]}</span>{lowest && <span className="lowest-label"><Icon name="check" size={13} /> Lowest</span>}</div>
                          <div className="offer-prices"><strong>{money(offer.price * 100)}</strong><span>MRP <s>{money(offer.mrp * 100)}</s></span><span className="discount">{discountPercent(offer.mrp, offer.price)}% off</span></div>
                          <div className={offer.inStock ? "stock" : "unavailable"}>{offer.inStock ? "In stock" : "Out of stock"}</div>
                          <time className="offer-time" dateTime={offer.fetchedAt} title="Fetched at"><Icon name="clock" size={13} />{displayDate(offer.fetchedAt)}</time>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </article>
            ))}
          </div>
        }
        <p className="catalog-note">Sample prices and availability are from a fixed demo snapshot. Prices are per pack.</p>
      </section>
    </>
  );
}
