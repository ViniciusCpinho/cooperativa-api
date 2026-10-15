import { Webhook } from "svix";
import { RoleUsuario } from "@/generated/prisma/client";
import { handle, HttpError, json } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function POST(request: Request) {
  return handle(async () => {
    const secret = process.env.CLERK_WEBHOOK_SIGNING_SECRET;
    if (!secret || secret.includes("...")) {
      throw new HttpError(400, "Webhook do Clerk não configurado");
    }

    const rawBody = await request.text();
    if (!rawBody) {
      throw new HttpError(400, "Corpo bruto do webhook ausente");
    }

    const svixId = request.headers.get("svix-id") ?? "";
    const svixTimestamp = request.headers.get("svix-timestamp") ?? "";
    const svixSignature = request.headers.get("svix-signature") ?? "";

    const webhook = new Webhook(secret);
    let event: { type: string; data: Record<string, unknown> };
    try {
      event = webhook.verify(rawBody, {
        "svix-id": svixId,
        "svix-timestamp": svixTimestamp,
        "svix-signature": svixSignature,
      }) as unknown as { type: string; data: Record<string, unknown> };
    } catch {
      throw new HttpError(400, "Assinatura do webhook inválida");
    }

    if (event.type === "user.created" || event.type === "user.updated") {
      const data = event.data;
      const clerkUserId = String(data.id);
      const emailAddresses = (data.email_addresses ?? []) as Array<{
        email_address?: string;
      }>;
      const email = emailAddresses[0]?.email_address;
      const firstName = data.first_name ? String(data.first_name) : "";
      const lastName = data.last_name ? String(data.last_name) : "";
      const nome = `${firstName} ${lastName}`.trim() || null;
      const publicMetadata = (data.public_metadata ?? {}) as { role?: string };
      const role =
        publicMetadata.role === "OPERADOR" ? RoleUsuario.OPERADOR : RoleUsuario.OPERADOR;

      await prisma().usuario.upsert({
        where: { clerkUserId },
        create: { clerkUserId, email, nome, role },
        update: { email, nome, role },
      });
    }

    if (event.type === "user.deleted") {
      const clerkUserId = String(event.data.id);
      await prisma().usuario.deleteMany({ where: { clerkUserId } });
    }

    return json({ received: true });
  });
}
