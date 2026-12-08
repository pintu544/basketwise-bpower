import { dispatch } from "../../../lib/api";
import { respond } from "../../../lib/http";

export const runtime = "nodejs";

function handle(request: Request, context: RouteContext<"/api/[...path]">) {
  return respond(async () => dispatch(request, (await context.params).path));
}

export { handle as GET, handle as HEAD, handle as POST, handle as PATCH, handle as DELETE, handle as PUT, handle as OPTIONS };
