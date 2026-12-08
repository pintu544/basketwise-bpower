import Link from "next/link";
import type { ReactNode } from "react";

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
  if (error) return <p className="feedback error" role="alert">{error}</p>;
  if (success) return <p className="feedback success" role="status">{success}</p>;
  return null;
}
