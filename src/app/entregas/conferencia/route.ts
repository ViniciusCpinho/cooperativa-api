import { badRequest, handle, json, queryParam, requireUser } from "@/lib/http";
import * as entregas from "@/lib/services/entregas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return handle(async () => {
    await requireUser(request);
    const produtorId = queryParam(request, "produtorId");
    const cicloId = queryParam(request, "cicloId");
    if (!produtorId || !cicloId) {
      throw badRequest("Informe produtorId e cicloId");
    }
    return json(await entregas.conferencia(produtorId, cicloId));
  });
}
