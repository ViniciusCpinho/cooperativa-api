import { handle, json, readJson, requireUser } from "@/lib/http";
import { createPedidoSchema } from "@/lib/schemas";
import * as pedidos from "@/lib/services/pedidos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export function GET(request: Request, context: Ctx) {
  return handle(async () => {
    await requireUser(request);
    const { id } = await context.params;
    return json(await pedidos.findOne(id));
  });
}

export function PATCH(request: Request, context: Ctx) {
  return handle(async () => {
    await requireUser(request);
    const { id } = await context.params;
    const dto = await readJson(request, createPedidoSchema);
    return json(await pedidos.update(id, dto));
  });
}

export function DELETE(request: Request, context: Ctx) {
  return handle(async () => {
    await requireUser(request);
    const { id } = await context.params;
    return json(await pedidos.remove(id));
  });
}
