import { invalid } from "./http";

export type JsonObject = Record<string, unknown>;

export function object(value: unknown): JsonObject {
  if (!value || typeof value !== "object" || Array.isArray(value)) return invalid("Expected a JSON object.");
  return value as JsonObject;
}

export async function body(request: Request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") ?? "")) {
    invalid("Send an application/json body.");
  }
  const reader = request.body?.getReader();
  if (!reader) return invalid("A JSON body is required.");
  const decoder = new TextDecoder();
  let content = "";
  let bytes = 0;
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > 32768) {
        await reader.cancel();
        return invalid("Request body is too large.");
      }
      content += decoder.decode(chunk.value, { stream: true });
    }
    content += decoder.decode();
    return object(JSON.parse(content));
  } catch (error) {
    if (error instanceof SyntaxError) return invalid("Send valid JSON.");
    throw error;
  }
}

export function string(value: unknown, label: string, min: number, max: number) {
  if (typeof value !== "string") return invalid(`${label} is required.`);
  const result = value.trim();
  if (result.length < min || result.length > max) {
    return invalid(`${label} must be ${min}–${max} characters.`);
  }
  return result;
}

export function integer(value: unknown, label: string, min: number, max: number) {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
    return invalid(`${label} must be a whole number between ${min} and ${max}.`);
  }
  return value;
}

export function choice<T extends string>(value: unknown, label: string, options: readonly T[]): T {
  if (typeof value !== "string" || !options.includes(value as T)) return invalid(`${label} must be one of ${options.join(", ")}.`);
  return value as T;
}
