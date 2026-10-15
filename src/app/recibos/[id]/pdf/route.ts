import { handle, pdfResponse, requireUser } from "@/lib/http";
import { reciboDuasVias } from "@/lib/pdf";
import * as entregas from "@/lib/services/entregas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export function GET(request: Request, context: Ctx) {
  return handle(async () => {
    await requireUser(request);
    const { id } = await context.params;
    const recibo = await entregas.findRecibo(id);
    const pdf = await reciboDuasVias(recibo);
    return pdfResponse(pdf, `recibo-${id}.pdf`);
  });
}
