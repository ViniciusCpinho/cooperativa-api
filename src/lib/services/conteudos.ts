import { notFound } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import type { z } from "zod";
import type { createConteudoSchema, updateConteudoSchema } from "@/lib/schemas";

type CreateConteudo = z.infer<typeof createConteudoSchema>;
type UpdateConteudo = z.infer<typeof updateConteudoSchema>;

const include = { unidadePadrao: true } as const;

export async function create(dto: CreateConteudo) {
  await ensureUnidade(dto.unidadePadraoId);
  return prisma().conteudo.create({
    data: {
      nome: dto.nome.trim(),
      unidadePadraoId: dto.unidadePadraoId,
      requerPeso: dto.requerPeso ?? false,
    },
    include,
  });
}

export function findAll() {
  return prisma().conteudo.findMany({
    include,
    orderBy: { nome: "asc" },
  });
}

export async function findOne(id: string) {
  const conteudo = await prisma().conteudo.findUnique({
    where: { id },
    include,
  });
  if (!conteudo) {
    throw notFound("Conteúdo não encontrado");
  }
  return conteudo;
}

export async function update(id: string, dto: UpdateConteudo) {
  await findOne(id);
  if (dto.unidadePadraoId) {
    await ensureUnidade(dto.unidadePadraoId);
  }
  return prisma().conteudo.update({
    where: { id },
    data: {
      ...(dto.nome !== undefined ? { nome: dto.nome.trim() } : {}),
      ...(dto.unidadePadraoId !== undefined
        ? { unidadePadraoId: dto.unidadePadraoId }
        : {}),
      ...(dto.requerPeso !== undefined ? { requerPeso: dto.requerPeso } : {}),
    },
    include,
  });
}

export async function remove(id: string) {
  await findOne(id);
  return prisma().conteudo.delete({ where: { id } });
}

async function ensureUnidade(id: string) {
  const unidade = await prisma().unidadeMedida.findUnique({ where: { id } });
  if (!unidade) {
    throw notFound("Unidade de medida não encontrada");
  }
}
