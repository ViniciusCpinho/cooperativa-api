import { handle, json, readJson, requireUser } from "@/lib/http";
import { updateCicloSchema } from "@/lib/schemas";
import * as ciclos from "@/lib/services/ciclos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export function GET(request: Request, context: Ctx) {
  return handle(async () => {
    await requireUser(request);
    const { id } = await context.params;
    return json(await ciclos.findOne(id));
  });
}

export function PATCH(request: Request, context: Ctx) {
  return handle(async () => {
    await requireUser(request);
    const { id } = await context.params;
    const dto = await readJson(request, updateCicloSchema);
    return json(await ciclos.update(id, dto));
  });
}

export function DELETE(request: Request, context: Ctx) {
  return handle(async () => {
    await requireUser(request);
    const { id } = await context.params;
    return json(await ciclos.remove(id));
  });
}
