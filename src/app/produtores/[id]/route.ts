import { handle, json, readJson, requireUser } from "@/lib/http";
import { updateProdutorSchema } from "@/lib/schemas";
import * as produtores from "@/lib/services/produtores";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export function GET(request: Request, context: Ctx) {
  return handle(async () => {
    await requireUser(request);
    const { id } = await context.params;
    return json(await produtores.findOne(id));
  });
}

export function PATCH(request: Request, context: Ctx) {
  return handle(async () => {
    await requireUser(request);
    const { id } = await context.params;
    const dto = await readJson(request, updateProdutorSchema);
    return json(await produtores.update(id, dto));
  });
}

export function DELETE(request: Request, context: Ctx) {
  return handle(async () => {
    await requireUser(request);
    const { id } = await context.params;
    return json(await produtores.remove(id));
  });
}
