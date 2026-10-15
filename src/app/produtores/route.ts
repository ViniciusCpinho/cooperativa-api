import { handle, json, readJson, requireUser } from "@/lib/http";
import { createProdutorSchema } from "@/lib/schemas";
import * as produtores from "@/lib/services/produtores";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return handle(async () => {
    await requireUser(request);
    return json(await produtores.findAll());
  });
}

export function POST(request: Request) {
  return handle(async () => {
    await requireUser(request);
    const dto = await readJson(request, createProdutorSchema);
    return json(await produtores.create(dto));
  });
}
