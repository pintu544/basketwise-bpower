"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ProductArt } from "./art";
import { Icon } from "./icons";
import { platformNames, type ComparisonProduct, type Platform } from "../lib/adapters/types";
import { compareProducts, discountPercent, packSavings, type ComparisonSort } from "../lib/domain";
import { displayDate, money } from "../lib/format";

export function Comparison({ products }: { products: ComparisonProduct[] }) {
  const [q, setQ] = useState("");
  const [platform, setPlatform] = useState<Platform | "">("");
  const [category, setCategory] = useState("");
  const [inStock, setInStock] = useState(false);
  const [sort, setSort] = useState<ComparisonSort>("default");
  const search = useRef<HTMLInputElement>(null);
  const matches = compareProducts(products, { q, platform: platform || undefined, inStock, sort });
  const result = category ? matches.filter((product) => product.category === category) : matches;
  const categories = Array.from(new Set(products.map((product) => product.category)));
  const categoryCounts = new Map<string, number>();
  for (const product of matches) {
    categoryCounts.set(product.category, (categoryCounts.get(product.category) ?? 0) + 1);
  }

  function clearFilters() {
    setQ("");
    setPlatform("");
    setCategory("");
    setInStock(false);
    setSort("default");
    search.current?.focus();
  }

  return (
    <>
      <section className="hero wrap">
        <div className="hero-copy">
          <h1>Compare grocery prices</h1>
          <p>See what the same pack costs on Blinkit and Zepto. Prices and stock are from a fixed demo snapshot.</p>
        </div>
        <div className="hero-aside">
          <div className="hero-platforms" aria-label="Compared platforms">
            <span className="platform blinkit">Blinkit</span><Icon name="compare" size={25} /><span className="platform zepto">Zepto</span>
          </div>
          <Link href="/marketplace">Explore the marketplace <Icon name="arrow" size={17} /></Link>
        </div>
      </section>
      <section className="wrap catalog" aria-labelledby="comparison-heading">
        <div className="comparison-toolbar">
          <div className="search-box" role="search" aria-label="Grocery comparison">
            <Icon name="search" />
            <label className="sr-only" htmlFor="compare-search">Search groceries</label>
            <input ref={search} id="compare-search" name="q" type="search" inputMode="search" autoComplete="off" maxLength={120} placeholder="Search milk, atta, noodles…" value={q} onChange={(event) => setQ(event.target.value)} />
          </div>
          <div className="filter-bar">
            <div className="segmented" role="group" aria-label="Category">
              {[["", "All groceries"], ...categories.map((label) => [label, label])].map(([value, label]) =>
                <button type="button" key={value} aria-pressed={category === value} onClick={() => setCategory(value)}>{label} <span className="chip-count">{value ? categoryCounts.get(value) ?? 0 : matches.length}</span></button>
              )}
            </div>
            <div className="filter-controls">
              <label className="check-label"><input type="checkbox" name="inStock" checked={inStock} onChange={(event) => setInStock(event.target.checked)} /> In stock</label>
              <label><span className="sr-only">Platform</span><select name="platform" value={platform} onChange={(event) => setPlatform(event.target.value as Platform | "")}><option value="">All stores</option><option value="blinkit">Blinkit</option><option value="zepto">Zepto</option></select></label>
              <label><span className="sr-only">Sort</span><select name="sort" value={sort} onChange={(event) => setSort(event.target.value as ComparisonSort)}><option value="default">Relevance</option><option value="price">Lowest price</option><option value="discount">Top discount</option></select></label>
            </div>
          </div>
        </div>
        <div className="section-heading">
          <div><h2 id="comparison-heading">Price comparison</h2><p className="result-count" role="status">{result.length} {result.length === 1 ? "product" : "products"}</p></div>
          <span className="snapshot">Mock data</span>
        </div>
        {result.length === 0 ? <div className="empty"><h3>No matching groceries</h3><p className="muted">Try another search or clear your filters to see every pack.</p><button type="button" className="button secondary" onClick={clearFilters}>Clear search and filters</button></div> :
          <div className="product-grid">
            {result.map((product) => {
              const savings = packSavings(product.offers);
              return (
                <article className="product-card comparison-card" key={product.id}>
                  <ProductArt kind={product.id} name={product.name} />
                  <div className="product-content">
                    <h3>{product.name}</h3><p className="muted pack-size">{product.pack} · {product.category}</p>
                    {savings && <p className="pack-savings">Save {money(savings.amountPaise)} per pack vs {platformNames[savings.comparedWith]}</p>}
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
              );
            })}
          </div>
        }
        <p className="catalog-note">Prices are per pack.</p>
      </section>
    </>
  );
}
