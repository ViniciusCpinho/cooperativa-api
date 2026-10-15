import { handle, json, readJson, requireUser } from "@/lib/http";
import { createEscolaSchema } from "@/lib/schemas";
import * as escolas from "@/lib/services/escolas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return handle(async () => {
    await requireUser(request);
    return json(await escolas.findAll());
  });
}

export function POST(request: Request) {
  return handle(async () => {
    await requireUser(request);
    const dto = await readJson(request, createEscolaSchema);
    return json(await escolas.create(dto));
  });
}
