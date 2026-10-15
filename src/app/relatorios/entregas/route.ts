import { handle, json, queryParam, requireUser } from "@/lib/http";
import * as relatorios from "@/lib/services/relatorios";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return handle(async () => {
    await requireUser(request);
    return json(
      await relatorios.entregas(
        queryParam(request, "periodo"),
        queryParam(request, "de"),
        queryParam(request, "ate"),
      ),
    );
  });
}
