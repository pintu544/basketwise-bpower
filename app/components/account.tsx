"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { errorMessage, send, useResource } from "../lib/client";
import type { Account, Role } from "../lib/models";
import { Feedback, Field, LoadState, PageIntro } from "./common";

const roleHomes: Record<Role, string> = { customer: "/marketplace", vendor: "/vendor", admin: "/admin" };

export function AccountScreen({ next }: { next?: string }) {
  const router = useRouter();
  const resource = useResource<{ user: Account | null }>("auth/me");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const account = resource.data?.user;
  const destination = (role: Role) => next === "/checkout" && role === "customer" ? next : roleHomes[role];

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const { user } = await send<{ user: Account }>("auth/login", "POST", { email, password });
      router.replace(destination(user.role));
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setPending(false); }
  }

  async function signOut() {
    setPending(true);
    setError("");
    try {
      await send("auth/logout", "POST");
      setEmail("");
      setPassword("");
      resource.reload();
    } catch (reason) { setError(errorMessage(reason)); }
    finally { setPending(false); }
  }

  return <section className="wrap content-page narrow">
    <PageIntro title={account ? "Your account" : "Sign in"} />
    {!resource.data ? <LoadState {...resource} retry={resource.reload} /> : account ? <div className="panel stack">
      <p><strong>{account.name}</strong><br /><span className="muted">{account.email} · {account.role}</span></p>
      <Feedback error={error} />
      <div className="actions"><Link className="button" href={destination(account.role)}>Continue as {account.role}</Link><button disabled={pending} className="button secondary" onClick={signOut}>Sign out</button></div>
    </div> : <>
      <form className="panel stack" method="post" onSubmit={signIn}>
        <Field label="Email"><input name="email" autoComplete="username" inputMode="email" autoCapitalize="none" spellCheck={false} required maxLength={120} value={email} onChange={(event) => setEmail(event.target.value)} /></Field>
        <Field label="Password"><input name="password" type="password" autoComplete="current-password" required maxLength={120} value={password} onChange={(event) => setPassword(event.target.value)} /></Field>
        <Feedback error={error} />
        <button className="button" type="submit" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
      </form>
      <div className="demo-box stack"><h2>Demo accounts</h2><p className="muted">Choose a role to fill the form. All three use <code>demo123</code>.</p>
        <div className="actions">{(["customer", "vendor", "admin"] as const).map((role) =>
          <button className="button secondary" type="button" key={role} onClick={() => { setEmail(`${role}@demo`); setPassword("demo123"); setError(""); }}>{role[0].toUpperCase() + role.slice(1)}</button>
        )}</div>
      </div>
      <p className="text-link-row"><Link href="/vendor/register">Register a vendor account</Link></p>
    </>}
  </section>;
}
