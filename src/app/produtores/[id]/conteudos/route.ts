import { handle, json, readJson, requireUser } from "@/lib/http";
import { vincularConteudoSchema } from "@/lib/schemas";
import * as produtores from "@/lib/services/produtores";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export function POST(request: Request, context: Ctx) {
  return handle(async () => {
    await requireUser(request);
    const { id } = await context.params;
    const dto = await readJson(request, vincularConteudoSchema);
    return json(await produtores.vincularConteudo(id, dto));
  });
}
