"use client";

import { useState, type FormEvent } from "react";
import { send, errorMessage, useResource } from "../lib/client";
import type { Category, Order, ProductView, Vendor } from "../lib/models";
import { CatalogEditor } from "./catalog-editor";
import { Feedback, Field, LoadState, PageIntro, SectionHeading, StatusPill } from "./common";
import { OrderDetail } from "./orders";

const sections = ["Vendors", "Products", "Categories", "Orders"] as const;
type Section = typeof sections[number];

function VendorRow({ vendor, reload }: { vendor: Vendor; reload: () => void }) {
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);

  async function update(data: { status?: "approved" | "rejected"; commissionBps?: number }) {
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      await send(`admin/vendors/${vendor.id}`, "PATCH", data);
      setSuccess(data.status ? `Vendor ${data.status}.` : "Commission updated.");
      reload();
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setBusy(false); }
  }

  function saveCommission(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = Number(new FormData(event.currentTarget).get("commission"));
    void update({ commissionBps: Math.round(value * 100) });
  }

  return <li className="vendor-admin-row">
    <div className="vendor-identity">
      <div className="actions"><h3>{vendor.name}</h3><StatusPill status={vendor.status} /></div>
      <p className="muted">{vendor.description}</p>
    </div>
    <div className="actions vendor-decisions">
      {vendor.status !== "approved" && <button type="button" className="button" disabled={busy} aria-label={`Approve ${vendor.name}`} onClick={() => update({ status: "approved" })}>Approve</button>}
      {vendor.status !== "rejected" && <button type="button" className="button secondary" disabled={busy} aria-label={`Reject ${vendor.name}`} onClick={() => update({ status: "rejected" })}>Reject</button>}
    </div>
    <form className="inline-form commission-form" aria-label={`Commission for ${vendor.name}`} method="post" onSubmit={saveCommission}>
      <Field label="Commission (%)"><input key={vendor.commissionBps} name="commission" type="number" inputMode="decimal" autoComplete="off" min="0" max="100" step=".01" required defaultValue={vendor.commissionBps / 100} /></Field>
      <button type="submit" className="button secondary" disabled={busy} aria-label={`Save commission for ${vendor.name}`}>Save commission</button>
    </form>
    <Feedback error={error} success={success} />
  </li>;
}

function CategoryManager() {
  const resource = useResource<{ categories: Category[] }>("categories");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [editing, setEditing] = useState<Category>();
  const [busy, setBusy] = useState(false);

  async function mutate(event: FormEvent<HTMLFormElement> | null, remove?: Category) {
    event?.preventDefault();
    const form = event?.currentTarget;
    const name = form ? new FormData(form).get("name") : undefined;
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      if (remove) await send(`admin/categories/${remove.id}`, "DELETE");
      else await send(editing ? `admin/categories/${editing.id}` : "admin/categories", editing ? "PATCH" : "POST", { name });
      setSuccess(remove ? "Category removed." : editing ? "Category renamed." : "Category added.");
      if (!remove || editing?.id === remove.id) {
        setEditing(undefined);
        form?.reset();
      }
      resource.reload();
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setBusy(false); }
  }

  if (!resource.data) return <LoadState {...resource} retry={resource.reload} />;
  return <div className="stack">
    <SectionHeading title="Categories" count={resource.data.categories.length} />
    <form className="panel inline-form" key={editing?.id ?? "new"} method="post" onSubmit={(event) => mutate(event)}>
      <Field label={editing ? "Rename category" : "New category name"}><input autoFocus={Boolean(editing)} name="name" autoComplete="off" minLength={2} maxLength={60} required defaultValue={editing?.name} /></Field>
      <button className="button" type="submit" disabled={busy}>{editing ? "Save category" : "Add category"}</button>
      {editing && <button className="button secondary" type="button" disabled={busy} onClick={() => setEditing(undefined)}>Cancel</button>}
    </form>
    <Feedback error={error} success={success} />
    {resource.data.categories.length > 0 ? <ul className="panel manage-list" role="list">{resource.data.categories.map((category) => <li className="category-row" key={category.id}>
      <strong>{category.name}</strong>
      <div className="actions"><button className="button secondary" type="button" disabled={busy} aria-label={`Rename ${category.name}`} onClick={() => setEditing(category)}>Rename</button><button className="plain-button" type="button" disabled={busy} aria-label={`Remove ${category.name}`} onClick={() => mutate(null, category)}>Remove</button></div>
    </li>)}</ul> : <div className="empty"><h3>No categories yet</h3><p className="muted">Add a category to group marketplace products.</p></div>}
  </div>;
}

function ManagedCatalog({ vendors }: { vendors: Vendor[] }) {
  const products = useResource<{ products: ProductView[] }>("admin/products");
  const categories = useResource<{ categories: Category[] }>("categories");
  if (!products.data) return <LoadState {...products} retry={products.reload} />;
  if (!categories.data) return <LoadState {...categories} retry={categories.reload} />;
  return <CatalogEditor products={products.data.products} categories={categories.data.categories} vendors={vendors} onChange={products.reload} />;
}

function AllOrders() {
  const resource = useResource<{ orders: Order[] }>("admin/orders");
  return <div className="stack">
    <SectionHeading title="All orders" count={resource.data?.orders.length} />
    {!resource.data ? <LoadState {...resource} retry={resource.reload} /> :
      resource.data.orders.length === 0 ? <div className="empty"><h3>No marketplace orders yet</h3><p className="muted">Completed demo checkouts will show up here.</p></div> :
        resource.data.orders.map((order) => <OrderDetail key={order.id} order={order} heading="h3" />)}
  </div>;
}

export function AdminDashboard() {
  const [section, setSection] = useState<Section>("Vendors");
  const resource = useResource<{ vendors: Vendor[] }>("admin/vendors");
  return <section className="wrap content-page manage-page">
    <PageIntro title="Admin dashboard"><p>Review vendors, manage the catalog and see marketplace orders.</p></PageIntro>
    {!resource.data ? <LoadState {...resource} retry={resource.reload} /> : <div className="stack">
      <div className="segmented manage-nav" role="group" aria-label="Admin sections">
        {sections.map((label) => <button key={label} type="button" aria-pressed={section === label} onClick={() => setSection(label)}>{label}</button>)}
      </div>
      {section === "Vendors" && <div className="stack">
        <SectionHeading title="Vendors" count={resource.data.vendors.length} />
        {resource.data.vendors.length > 0 ?
          <ul className="panel manage-list" role="list">{[...resource.data.vendors].sort((a, b) => Number(b.status === "pending") - Number(a.status === "pending")).map((vendor) =>
            <VendorRow key={vendor.id} vendor={vendor} reload={resource.reload} />)}</ul> :
          <div className="empty"><h3>No vendors yet</h3><p className="muted">New vendor applications will show up here.</p></div>}
      </div>}
      {section === "Products" && <ManagedCatalog vendors={resource.data.vendors} />}
      {section === "Categories" && <CategoryManager />}
      {section === "Orders" && <AllOrders />}
    </div>}
  </section>;
}
