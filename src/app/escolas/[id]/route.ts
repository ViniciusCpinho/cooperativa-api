import { handle, json, readJson, requireUser } from "@/lib/http";
import { updateEscolaSchema } from "@/lib/schemas";
import * as escolas from "@/lib/services/escolas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export function GET(request: Request, context: Ctx) {
  return handle(async () => {
    await requireUser(request);
    const { id } = await context.params;
    return json(await escolas.findOne(id));
  });
}

export function PATCH(request: Request, context: Ctx) {
  return handle(async () => {
    await requireUser(request);
    const { id } = await context.params;
    const dto = await readJson(request, updateEscolaSchema);
    return json(await escolas.update(id, dto));
  });
}

export function DELETE(request: Request, context: Ctx) {
  return handle(async () => {
    await requireUser(request);
    const { id } = await context.params;
    return json(await escolas.remove(id));
  });
}
