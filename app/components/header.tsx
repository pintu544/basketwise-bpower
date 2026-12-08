"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "../lib/cart";
import { Icon } from "./icons";

export function Header() {
  const path = usePathname();
  const count = useCart().reduce((sum, item) => sum + item.quantity, 0);
  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <Link className="wordmark" href="/"><span className="brand-mark"><Icon name="bag" size={21} /></span>Basketwise</Link>
        <nav aria-label="Main navigation" className="main-nav">
          <Link href="/" aria-current={path === "/" ? "page" : undefined}>Compare</Link>
          <Link href="/marketplace" aria-current={path === "/marketplace" ? "page" : undefined}>Marketplace</Link>
        </nav>
        <div className="header-actions">
          <Link className="account-link" href="/login">Account</Link>
          <Link className="cart-link" href="/cart"><Icon name="bag" size={18} /> Cart{count > 0 && <span className="cart-count">{count}</span>}</Link>
        </div>
      </div>
    </header>
  );
}
