import Link from "next/link";
import type { ReactNode } from "react";
import type { OrderStatus, VendorStatus } from "../lib/models";

export function PageIntro({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="page-intro"><h1>{title}</h1>{children && <div className="intro-copy">{children}</div>}</div>;
}

export function LoadState({ error, status, next, retry }: { error?: string; status?: number; next?: string; retry?: () => void }) {
  if (!error) return <p className="muted" role="status">Loading…</p>;
  return <div className="empty">
    <p className="feedback error" role="alert">{error}</p>
    {status === 401 || status === 403
      ? <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="button secondary">Open account</Link>
      : retry && status !== 404 && <button type="button" className="button secondary" onClick={retry}>Try again</button>}
  </div>;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}

export function Feedback({ error, success }: { error?: string; success?: string }) {
  return <>
    {error && <p className="feedback error" role="alert">{error}</p>}
    <p className={!error && success ? "feedback success" : "sr-only"} role="status">{!error && success}</p>
  </>;
}

const checkoutSteps = ["Cart", "Details", "Done"] as const;

export function CheckoutProgress({ step }: { step: typeof checkoutSteps[number] }) {
  return <ol className="checkout-progress" role="list" aria-label="Checkout progress">
    {checkoutSteps.map((label) => <li key={label} aria-current={label === step ? "step" : undefined}>{label}</li>)}
  </ol>;
}

export function SectionHeading({ title, count, children }: { title: string; count?: number; children?: ReactNode }) {
  return <div className="section-heading manage-heading">
    <h2>{title}{count !== undefined && <span className="section-count"> {count}</span>}</h2>
    {children}
  </div>;
}

export function StatusPill({ status }: { status: OrderStatus | VendorStatus }) {
  return <span className={`state-pill state-${status}`}>{status[0].toUpperCase() + status.slice(1)}</span>;
}
