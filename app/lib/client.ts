"use client";

import { useEffect, useState } from "react";

export class RequestError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`/api/${path}`, { cache: "no-store", ...options });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new RequestError(response.status, data?.error?.message ?? "Request failed. Try again.");
  if (data === null) throw new RequestError(response.status, "The server returned an empty response. Try again.");
  return data as T;
}

export function send<T>(path: string, method: "POST" | "PATCH" | "DELETE", data?: object, headers?: HeadersInit) {
  const requestHeaders = new Headers(headers);
  if (data) requestHeaders.set("Content-Type", "application/json");
  return api<T>(path, { method, body: data ? JSON.stringify(data) : undefined, headers: requestHeaders });
}

export const errorMessage = (error: unknown) => error instanceof Error ? error.message : "Something went wrong. Try again.";

export function useResource<T>(path: string) {
  const [result, setResult] = useState<{ data?: T; error?: string; status?: number }>({});
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let live = true;
    const controller = new AbortController();
    api<T>(path, { signal: controller.signal })
      .then((data) => { if (live) setResult({ data }); })
      .catch((error: unknown) => { if (live) setResult({ error: errorMessage(error), status: error instanceof RequestError ? error.status : undefined }); });
    return () => { live = false; controller.abort(); };
  }, [path, revision]);

  return { ...result, reload: () => setRevision((value) => value + 1) };
}
