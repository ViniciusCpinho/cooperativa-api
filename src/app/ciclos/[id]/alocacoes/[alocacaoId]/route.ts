import { handle, json, readJson, requireUser } from "@/lib/http";
import { createAlocacaoSchema } from "@/lib/schemas";
import * as ciclos from "@/lib/services/ciclos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string; alocacaoId: string }> };

export function PATCH(request: Request, context: Ctx) {
  return handle(async () => {
    await requireUser(request);
    const { id, alocacaoId } = await context.params;
    const dto = await readJson(request, createAlocacaoSchema);
    return json(await ciclos.atualizarAlocacao(id, alocacaoId, dto));
  });
}

export function DELETE(request: Request, context: Ctx) {
  return handle(async () => {
    await requireUser(request);
    const { id, alocacaoId } = await context.params;
    return json(await ciclos.removerAlocacao(id, alocacaoId));
  });
}
