export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export const invalid = (message: string): never => { throw new ApiError(400, "VALIDATION_ERROR", message); };
export const missing = (message: string): never => { throw new ApiError(404, "NOT_FOUND", message); };
export const conflict = (message: string): never => { throw new ApiError(409, "CONFLICT", message); };

export async function respond(action: () => unknown | Promise<unknown>) {
  try {
    const result = await action();
    if (result instanceof Response) return result;
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof ApiError) {
      return Response.json({ error: { code: error.code, message: error.message } }, {
        status: error.status, headers: { "Cache-Control": "no-store" }
      });
    }
    console.error(error);
    return Response.json({ error: { code: "INTERNAL_ERROR", message: "Something went wrong. Try again." } }, { status: 500 });
  }
}
