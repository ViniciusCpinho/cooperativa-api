import { handle, json, requireUser } from "@/lib/http";
import * as produtores from "@/lib/services/produtores";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string; conteudoId: string }> };

export function DELETE(request: Request, context: Ctx) {
  return handle(async () => {
    await requireUser(request);
    const { id, conteudoId } = await context.params;
    return json(await produtores.desvincularConteudo(id, conteudoId));
  });
}
