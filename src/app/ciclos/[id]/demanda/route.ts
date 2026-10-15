import { handle, json, requireUser } from "@/lib/http";
import * as ciclos from "@/lib/services/ciclos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export function GET(request: Request, context: Ctx) {
  return handle(async () => {
    await requireUser(request);
    const { id } = await context.params;
    return json(await ciclos.demanda(id));
  });
}
