"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { errorMessage, send, useResource } from "../lib/client";
import { nextStatus } from "../lib/domain";
import { displayDate } from "../lib/format";
import type { Category, ProductView, Vendor, VendorFulfillment } from "../lib/models";
import { CatalogEditor } from "./catalog-editor";
import { Feedback, Field, LoadState, PageIntro, SectionHeading, StatusPill } from "./common";
import { VendorOrderDetails } from "./orders";

interface VendorDashboardData {
  vendor: Vendor;
  products: ProductView[];
  categories: Category[];
  orders: VendorFulfillment[];
}

export function VendorDashboard() {
  const data = useResource<VendorDashboardData>("vendors/me");
  const [section, setSection] = useState<"products" | "orders">("products");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const vendor = data.data?.vendor;

  async function advance(part: VendorFulfillment) {
    const status = nextStatus(part.status);
    if (!status) return;
    setBusy(part.id);
    setError("");
    setSuccess("");
    try {
      await send(`vendor-orders/${part.id}`, "PATCH", { status });
      setSuccess(`Order updated to ${status}.`);
      data.reload();
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setBusy(""); }
  }

  return <section className="wrap content-page manage-page">
    <PageIntro title="Vendor dashboard">{vendor ?
      <div className="vendor-overview"><strong>{vendor.name}</strong><StatusPill status={vendor.status} /><span>{vendor.commissionBps / 100}% commission</span></div> :
      <p>Manage your products, inventory and fulfillment.</p>}</PageIntro>
    {!data.data || !vendor ? <>
      <LoadState {...data} retry={data.reload} />
      <p className="text-link-row"><Link href="/vendor/register">Register a vendor account</Link></p>
    </> : <div className="stack">
      <div className="segmented manage-nav" role="group" aria-label="Vendor sections">
        <button type="button" aria-pressed={section === "products"} onClick={() => setSection("products")}>Products</button>
        <button type="button" aria-pressed={section === "orders"} onClick={() => setSection("orders")}>Vendor orders</button>
      </div>
      {section === "products" && (vendor.status === "approved" ?
        <CatalogEditor products={data.data.products} categories={data.data.categories} onChange={data.reload} /> :
        <div className="stack">
          <SectionHeading title="Products" count={data.data.products.length} />
          <div className="empty"><h3>{vendor.status === "pending" ? "Application under review" : "Application rejected"}</h3><p className="muted">Admin approval is required to list and edit products.</p></div>
        </div>)}
      {section === "orders" && <div className="stack">
        <SectionHeading title="Vendor orders" count={data.data.orders.length} />
        <Feedback error={error} success={success} />
        {data.data.orders.length === 0 ? <div className="empty"><h3>No vendor orders yet</h3><p className="muted">Orders that include your listings will show up here.</p></div> :
          data.data.orders.map((part) => <article className="panel stack fulfillment-panel" key={part.id}>
            <div><h3 className="order-id">Order #{part.orderId.slice(0, 8)}</h3><p className="muted">{displayDate(part.createdAt)} · {part.customerName} · {part.address}</p></div>
            <VendorOrderDetails part={part} heading="h4" />
            {nextStatus(part.status) && <button type="button" className="button" disabled={Boolean(busy)} onClick={() => advance(part)}>{busy === part.id ? "Updating…" : `Mark as ${nextStatus(part.status)}`}</button>}
          </article>)}
      </div>}
    </div>}
  </section>;
}

export function VendorRegistration() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const data = new FormData(event.currentTarget);
    try {
      await send("vendors", "POST", Object.fromEntries(data));
      router.replace("/vendor");
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setBusy(false); }
  }

  return <section className="wrap content-page narrow">
    <Link className="back-link" href="/vendor">← Vendor dashboard</Link>
    <PageIntro title="Register as a vendor"><p>Your business can list products after admin approval. Registration signs you into the new vendor account.</p></PageIntro>
    <form className="panel stack" method="post" onSubmit={register}>
      <Field label="Business name"><input name="name" autoComplete="organization" required minLength={2} maxLength={80} /></Field>
      <Field label="Business email"><input name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} required maxLength={120} /></Field>
      <Field label="Password"><input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={120} /></Field>
      <Field label="Business description"><textarea name="description" autoComplete="off" rows={3} required minLength={2} maxLength={500} /></Field>
      <p className="muted">Use demo details and a password you use only here.</p>
      <Feedback error={error} />
      <button type="submit" className="button" disabled={busy}>{busy ? "Submitting…" : "Submit application"}</button>
    </form>
  </section>;
}
