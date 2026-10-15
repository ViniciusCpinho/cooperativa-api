import { handle, json, readJson, requireUser } from "@/lib/http";
import { createConteudoSchema } from "@/lib/schemas";
import * as conteudos from "@/lib/services/conteudos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return handle(async () => {
    await requireUser(request);
    return json(await conteudos.findAll());
  });
}

export function POST(request: Request) {
  return handle(async () => {
    await requireUser(request);
    const dto = await readJson(request, createConteudoSchema);
    return json(await conteudos.create(dto));
  });
}
