import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { hasRole } from "./domain";
import { ApiError } from "./http";
import type { Account, Role } from "./models";
import { publicAccount, store } from "./store";

const cookieName = "basketwise_session";
const sessionSeconds = 60 * 60 * 8;

function signature(data: string) {
  return createHmac("sha256", store.sessionSecret).update(data).digest("base64url");
}

export function readAccount(request: Request): Account | null {
  const cookie = request.headers.get("cookie")?.split(";").map((entry) => entry.trim())
    .find((entry) => entry.startsWith(`${cookieName}=`));
  if (!cookie) return null;
  const [data, signed, extra] = cookie.slice(cookieName.length + 1).split(".");
  if (!data || !signed || !/^[A-Za-z0-9_-]+$/.test(signed) || extra !== undefined) return null;
  const expected = signature(data);
  if (signed.length !== expected.length || !timingSafeEqual(Buffer.from(signed), Buffer.from(expected))) return null;
  try {
    const payload = JSON.parse(Buffer.from(data, "base64url").toString()) as { id?: string; exp?: number };
    if (!payload.id || typeof payload.exp !== "number" || payload.exp <= Date.now()) return null;
    const user = store.users.get(payload.id);
    return user ? publicAccount(user) : null;
  } catch {
    return null;
  }
}

export function requireRole(request: Request, ...roles: Role[]) {
  const account = readAccount(request);
  if (!account) throw new ApiError(401, "UNAUTHENTICATED", "Sign in to continue.");
  if (!hasRole(account, roles)) throw new ApiError(403, "FORBIDDEN", "This account cannot perform that action.");
  return account;
}

export function accountResponse(request: Request, account: Account | null, status = 200) {
  const response = NextResponse.json({ user: account }, { status, headers: { "Cache-Control": "no-store" } });
  const data = account ? Buffer.from(JSON.stringify({ id: account.id, exp: Date.now() + sessionSeconds * 1000 })).toString("base64url") : "";
  const secure = new URL(request.url).protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
  response.cookies.set(cookieName, account ? `${data}.${signature(data)}` : "", {
    httpOnly: true, sameSite: "lax", secure, path: "/", maxAge: account ? sessionSeconds : 0
  });
  return response;
}
