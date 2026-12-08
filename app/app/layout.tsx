import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Header } from "../components/header";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Basketwise | Grocery price comparison", template: "%s · Basketwise" },
  description: "Compare grocery prices and shop the demo marketplace from local vendors."
};

export const viewport: Viewport = { viewportFit: "cover", themeColor: "#f8f8f2" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN">
      <body>
        <a href="#main" className="skip-link">Skip to content</a>
        <Header />
        <main id="main" tabIndex={-1}>{children}</main>
        <footer className="site-footer"><div className="wrap footer-inner">
          <Link href="/" className="wordmark">Basketwise</Link>
          <nav aria-label="Footer navigation"><Link href="/orders">Orders</Link><Link href="/vendor">Vendor</Link><Link href="/admin">Admin</Link><Link href="/architecture">Architecture</Link></nav>
        </div></footer>
      </body>
    </html>
  );
}
