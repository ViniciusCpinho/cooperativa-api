import { handle, json, queryParam, readJson, requireUser } from "@/lib/http";
import { createEntregaSchema } from "@/lib/schemas";
import * as entregas from "@/lib/services/entregas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return handle(async () => {
    await requireUser(request);
    const limit = queryParam(request, "limit");
    return json(
      await entregas.findAll(
        queryParam(request, "cicloId"),
        queryParam(request, "produtorId"),
        limit ? Number(limit) : 20,
      ),
    );
  });
}

export function POST(request: Request) {
  return handle(async () => {
    await requireUser(request);
    const dto = await readJson(request, createEntregaSchema);
    return json(await entregas.create(dto));
  });
}
