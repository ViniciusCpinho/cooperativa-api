import { handle, json, readJson, requireUser } from "@/lib/http";
import { createEntregaSchema } from "@/lib/schemas";
import * as entregas from "@/lib/services/entregas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export function GET(request: Request, context: Ctx) {
  return handle(async () => {
    await requireUser(request);
    const { id } = await context.params;
    return json(await entregas.findOne(id));
  });
}

export function PATCH(request: Request, context: Ctx) {
  return handle(async () => {
    await requireUser(request);
    const { id } = await context.params;
    const dto = await readJson(request, createEntregaSchema);
    return json(await entregas.update(id, dto));
  });
}

export function DELETE(request: Request, context: Ctx) {
  return handle(async () => {
    await requireUser(request);
    const { id } = await context.params;
    return json(await entregas.remove(id));
  });
}
