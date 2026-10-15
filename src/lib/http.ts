import { verifyToken } from "@clerk/backend";
import { Prisma } from "@/generated/prisma/client";
import type { ZodType } from "zod";

export class HttpError extends Error {
  status: number;
  bodyMessage: string | string[];

  constructor(status: number, message: string | string[]) {
    super(Array.isArray(message) ? message.join("\n") : message);
    this.name = "HttpError";
    this.status = status;
    this.bodyMessage = message;
  }
}

export function badRequest(message: string) {
  return new HttpError(400, message);
}

export function notFound(message: string) {
  return new HttpError(404, message);
}

const errorNames: Record<number, string> = {
  400: "Bad Request",
  401: "Unauthorized",
  404: "Not Found",
  409: "Conflict",
  500: "Internal Server Error",
};

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
  "Access-Control-Allow-Headers":
    "Authorization, Content-Type, Accept, svix-id, svix-timestamp, svix-signature",
};

export function withCors(response: Response) {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(corsHeaders)) {
    headers.set(key, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export function json(data: unknown, status = 200) {
  if (data === undefined) {
    return new Response(null, { status });
  }
  return Response.json(data, { status });
}

export function pdfResponse(buffer: Buffer, filename: string) {
  return new Response(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

export async function handle(fn: () => Promise<Response>) {
  try {
    return withCors(await fn());
  } catch (error) {
    if (error instanceof HttpError) {
      return withCors(errorBody(error.status, error.bodyMessage));
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      return withCors(prismaError(error.code));
    }

    console.error(error);
    return withCors(errorBody(500, "Erro interno"));
  }
}

function errorBody(status: number, message: string | string[]) {
  return Response.json(
    {
      message,
      error: errorNames[status] ?? "Error",
      statusCode: status,
    },
    { status },
  );
}

function prismaError(code: string) {
  switch (code) {
    case "P2002":
      return errorBody(409, "Já existe um registro com esse valor único");
    case "P2025":
      return errorBody(404, "Registro não encontrado");
    case "P2003":
      return errorBody(
        409,
        "Não é possível excluir porque este cadastro está em uso",
      );
    default:
      return errorBody(409, "Erro ao persistir dados");
  }
}

export async function requireUser(request: Request) {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) {
    throw new HttpError(401, "Token de autenticação ausente");
  }

  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey || secretKey.includes("...")) {
    throw new HttpError(401, "Clerk não configurado no servidor");
  }

  try {
    const payload = await verifyToken(header.slice(7), { secretKey });
    const metadata = (payload.publicMetadata ?? {}) as Record<string, string>;
    return {
      clerkUserId: payload.sub,
      role: metadata.role ?? "OPERADOR",
      email: typeof payload.email === "string" ? payload.email : undefined,
    };
  } catch {
    throw new HttpError(401, "Token inválido ou expirado");
  }
}

export async function readJson<T>(request: Request, schema: ZodType<T>) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new HttpError(400, "JSON inválido");
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const messages = parsed.error.issues.map((issue) => {
      const path = issue.path.join(".");
      return path ? `${path}: ${issue.message}` : issue.message;
    });
    throw new HttpError(400, messages.length > 0 ? messages : "Dados inválidos");
  }

  return parsed.data;
}

export function queryParam(request: Request, name: string) {
  const value = new URL(request.url).searchParams.get(name);
  return value === null || value === "" ? undefined : value;
}
