import { handle, json, readJson, requireUser } from "@/lib/http";
import { createCicloSchema } from "@/lib/schemas";
import * as ciclos from "@/lib/services/ciclos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return handle(async () => {
    await requireUser(request);
    return json(await ciclos.findAll());
  });
}

export function POST(request: Request) {
  return handle(async () => {
    await requireUser(request);
    const dto = await readJson(request, createCicloSchema);
    return json(await ciclos.create(dto));
  });
}
