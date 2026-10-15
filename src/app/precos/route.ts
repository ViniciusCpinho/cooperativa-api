import { handle, json, queryParam, readJson, requireUser } from "@/lib/http";
import { createPrecoSchema } from "@/lib/schemas";
import * as precos from "@/lib/services/precos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return handle(async () => {
    await requireUser(request);
    return json(await precos.findAll(queryParam(request, "conteudoId")));
  });
}

export function POST(request: Request) {
  return handle(async () => {
    await requireUser(request);
    const dto = await readJson(request, createPrecoSchema);
    return json(await precos.create(dto));
  });
}
