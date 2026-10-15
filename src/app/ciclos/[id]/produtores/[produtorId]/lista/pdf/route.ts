import { handle, pdfResponse, requireUser } from "@/lib/http";
import { listaProdutor } from "@/lib/pdf";
import * as pedidos from "@/lib/services/pedidos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string; produtorId: string }> };

export function GET(request: Request, context: Ctx) {
  return handle(async () => {
    await requireUser(request);
    const { id, produtorId } = await context.params;
    const lista = await pedidos.listaDoProdutor(id, produtorId);
    const pdf = await listaProdutor(lista);
    const slug = lista.produtor.nome.replace(/\s+/g, "-").toLowerCase();
    return pdfResponse(pdf, `lista-${slug}.pdf`);
  });
}
