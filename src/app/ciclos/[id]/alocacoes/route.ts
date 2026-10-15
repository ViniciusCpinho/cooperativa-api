import { handle, json, readJson, requireUser } from "@/lib/http";
import { createAlocacaoSchema } from "@/lib/schemas";
import * as ciclos from "@/lib/services/ciclos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export function POST(request: Request, context: Ctx) {
  return handle(async () => {
    await requireUser(request);
    const { id } = await context.params;
    const dto = await readJson(request, createAlocacaoSchema);
    return json(await ciclos.criarAlocacao(id, dto));
  });
}
