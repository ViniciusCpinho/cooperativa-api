import { handle, json, queryParam, readJson, requireUser } from "@/lib/http";
import { createPedidoSchema } from "@/lib/schemas";
import * as pedidos from "@/lib/services/pedidos";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return handle(async () => {
    await requireUser(request);
    return json(
      await pedidos.findAll(
        queryParam(request, "cicloId"),
        queryParam(request, "escolaId"),
      ),
    );
  });
}

export function POST(request: Request) {
  return handle(async () => {
    await requireUser(request);
    const dto = await readJson(request, createPedidoSchema);
    return json(await pedidos.create(dto));
  });
}
