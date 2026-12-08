"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "../lib/cart";
import { Icon } from "./icons";

const destinations = [
  { href: "/", label: "Compare", icon: "compare" },
  { href: "/marketplace", label: "Shop", icon: "shop" },
  { href: "/cart", label: "Cart", icon: "bag" },
  { href: "/orders", label: "Orders", icon: "receipt" }
] as const;

export function Header() {
  const path = usePathname();
  const count = useCart().reduce((sum, item) => sum + item.quantity, 0);
  const section = path.startsWith("/product/") ? "/marketplace" :
    path === "/checkout" ? "/cart" : path.startsWith("/orders/") ? "/orders" : path;
  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <Link className="wordmark" href="/"><span className="brand-mark"><Icon name="bag" size={21} /></span>Basketwise</Link>
        <nav aria-label="Main navigation" className="main-nav">
          {destinations.map(({ href, label, icon }) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : section === href ? "location" : undefined}>
              <span className="nav-icon">
                <Icon name={icon} />
                {href === "/cart" && count > 0 && <span className="cart-count" aria-hidden="true">{count}</span>}
              </span>
              {label}
              {href === "/cart" && count > 0 && <span className="sr-only">, {count} {count === 1 ? "item" : "items"}</span>}
            </Link>
          ))}
        </nav>
        <Link className="account-link" href="/login" aria-current={path === "/login" ? "page" : undefined}>Account</Link>
      </div>
    </header>
  );
}
