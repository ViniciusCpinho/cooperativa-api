import { handle, json, requireUser } from "@/lib/http";
import * as pedidos from "@/lib/services/pedidos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export function GET(request: Request, context: Ctx) {
  return handle(async () => {
    await requireUser(request);
    const { id } = await context.params;
    return json(await pedidos.produtoresComItens(id));
  });
}
