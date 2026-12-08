"use client";

import { useState, type FormEvent } from "react";
import { errorMessage, RequestError, send } from "../lib/client";
import { money } from "../lib/format";
import type { Category, ProductView, Vendor } from "../lib/models";
import { Feedback, Field, SectionHeading } from "./common";

export function CatalogEditor({ products, categories, vendors, onChange }: {
  products: ProductView[];
  categories: Category[];
  vendors?: Vendor[];
  onChange: () => void;
}) {
  const [editor, setEditor] = useState<ProductView | "new">();
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState<string>();
  const existing = editor === "new" ? undefined : editor;
  const approved = vendors?.filter((vendor) => vendor.status === "approved");
  const canCreate = categories.length > 0 && (!approved || approved.length > 0);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setStatus("");
    const fields = new FormData(event.currentTarget);
    const input = {
      name: fields.get("name"), pack: fields.get("pack"), description: fields.get("description"),
      categoryId: fields.get("categoryId"), vendorId: fields.get("vendorId") ?? undefined,
      pricePaise: Math.round(Number(fields.get("price")) * 100), stock: Number(fields.get("stock"))
    };
    try {
      const changes = existing ? Object.fromEntries(
        (Object.keys(input) as (keyof typeof input)[]).filter((key) => key !== "vendorId" && input[key] !== existing[key])
          .map((key) => [key, input[key]])
      ) : input;
      if (existing && "stock" in changes) {
        Object.assign(changes, { expectedStock: existing.stock });
      }
      if (!existing || Object.keys(changes).length > 0) {
        await send(existing ? `products/${existing.id}` : "products", existing ? "PATCH" : "POST", changes);
        onChange();
      }
      setEditor(undefined);
      setStatus(existing && Object.keys(changes).length === 0 ? "No changes to save." : existing ? "Product updated." : "Product added.");
    } catch (reason) {
      setError(errorMessage(reason));
      if (reason instanceof RequestError && reason.status === 409) onChange();
    } finally { setBusy(false); }
  }

  async function archive(id: string) {
    setBusy(true);
    setError("");
    setStatus("");
    try {
      await send(`products/${id}`, "DELETE");
      if (existing?.id === id) setEditor(undefined);
      setConfirmArchive(undefined);
      setStatus("Product archived.");
      onChange();
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setBusy(false); }
  }

  function edit(product: ProductView | "new") {
    setEditor(product);
    setConfirmArchive(undefined);
    setError("");
    setStatus("");
  }

  return <div className="stack">
    <SectionHeading title="Products" count={products.length}>{canCreate && <button className="button" type="button" disabled={busy} onClick={() => edit("new")}>Add product</button>}</SectionHeading>
    {editor && <form key={existing?.id ?? "new"} className="panel stack" method="post" onSubmit={save} aria-labelledby="product-form-title">
      <h3 id="product-form-title">{existing ? `Edit ${existing.name}` : "New product"}</h3>
      <div className="form-grid">
        <Field label="Product name"><input autoFocus name="name" autoComplete="off" defaultValue={existing?.name} required minLength={2} maxLength={80} /></Field>
        <Field label="Pack size"><input name="pack" autoComplete="off" defaultValue={existing?.pack} required maxLength={40} placeholder="500 g" /></Field>
        <Field label="Category"><select name="categoryId" required defaultValue={existing?.categoryId ?? ""}><option value="" disabled>Choose a category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></Field>
        {!existing && approved && <Field label="Vendor"><select name="vendorId" required defaultValue=""><option value="" disabled>Choose a vendor</option>{approved.map((vendor) => <option key={vendor.id} value={vendor.id}>{vendor.name}</option>)}</select></Field>}
        <Field label="Price (₹)"><input name="price" type="number" inputMode="decimal" autoComplete="off" min=".01" max="100000" step=".01" required defaultValue={existing ? existing.pricePaise / 100 : undefined} /></Field>
        <Field label="Stock quantity"><input name="stock" type="number" inputMode="numeric" autoComplete="off" min="0" max="100000" step="1" required defaultValue={existing?.stock ?? 0} /></Field>
      </div>
      <Field label="Description"><textarea name="description" autoComplete="off" rows={3} required minLength={2} maxLength={500} defaultValue={existing?.description} /></Field>
      <div className="actions"><button className="button" type="submit" disabled={busy}>{busy ? "Saving…" : "Save product"}</button><button className="button secondary" type="button" disabled={busy} onClick={() => setEditor(undefined)}>Cancel</button></div>
    </form>}
    <Feedback error={error} success={status} />
    {products.length > 0 ? <ul className="panel manage-list" role="list">{products.map((product) => <li className="catalog-row" key={product.id}>
      <div><h3>{product.name}</h3><p className="muted">{product.pack} · {product.categoryName}{vendors && ` · ${product.vendorName}`}</p></div>
      <div className="inventory"><strong>{money(product.pricePaise)}</strong><span>{product.stock > 0 ? `${product.stock} in stock` : "Out of stock"}</span></div>
      {confirmArchive === product.id ? <div className="actions"><button type="button" className="button danger" disabled={busy} onClick={() => archive(product.id)}>Confirm archive</button><button type="button" className="button secondary" disabled={busy} onClick={() => setConfirmArchive(undefined)}>Cancel</button></div> :
        <div className="actions"><button className="button secondary" type="button" disabled={busy} aria-label={`Edit ${product.name}`} onClick={() => edit(product)}>Edit</button><button className="plain-button" type="button" disabled={busy} aria-label={`Archive ${product.name}`} onClick={() => setConfirmArchive(product.id)}>Archive</button></div>}
    </li>)}</ul> : <div className="empty">
      <h3>No products yet</h3>
      <p className="muted">{canCreate ? "Use Add product to create the first listing." :
        categories.length === 0 ? "Add a category before creating listings." : "Approve a vendor before creating listings."}</p>
    </div>}
  </div>;
}
