import { handle, pdfResponse, queryParam, requireUser } from "@/lib/http";
import { relatorioEntregas } from "@/lib/pdf";
import * as relatorios from "@/lib/services/relatorios";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return handle(async () => {
    await requireUser(request);
    const relatorio = await relatorios.entregas(
      queryParam(request, "periodo"),
      queryParam(request, "de"),
      queryParam(request, "ate"),
    );
    const pdf = await relatorioEntregas(relatorio);
    return pdfResponse(pdf, "relatorio-entregas.pdf");
  });
}
