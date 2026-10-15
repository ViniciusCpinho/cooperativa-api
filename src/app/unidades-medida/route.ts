import { handle, json, readJson, requireUser } from "@/lib/http";
import { createUnidadeSchema } from "@/lib/schemas";
import * as unidades from "@/lib/services/unidades";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return handle(async () => {
    await requireUser(request);
    return json(await unidades.findAll());
  });
}

export function POST(request: Request) {
  return handle(async () => {
    await requireUser(request);
    const dto = await readJson(request, createUnidadeSchema);
    return json(await unidades.create(dto));
  });
}
