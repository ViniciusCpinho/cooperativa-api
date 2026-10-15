import { notFound } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import type { z } from "zod";
import type { createUnidadeSchema, updateUnidadeSchema } from "@/lib/schemas";

type CreateUnidade = z.infer<typeof createUnidadeSchema>;
type UpdateUnidade = z.infer<typeof updateUnidadeSchema>;

export function create(dto: CreateUnidade) {
  return prisma().unidadeMedida.create({
    data: { nome: dto.nome.trim(), sigla: dto.sigla.trim().toLowerCase() },
  });
}

export function findAll() {
  return prisma().unidadeMedida.findMany({ orderBy: { nome: "asc" } });
}

export async function findOne(id: string) {
  const unidade = await prisma().unidadeMedida.findUnique({ where: { id } });
  if (!unidade) {
    throw notFound("Unidade de medida não encontrada");
  }
  return unidade;
}

export async function update(id: string, dto: UpdateUnidade) {
  await findOne(id);
  return prisma().unidadeMedida.update({
    where: { id },
    data: {
      ...(dto.nome !== undefined ? { nome: dto.nome.trim() } : {}),
      ...(dto.sigla !== undefined ? { sigla: dto.sigla.trim().toLowerCase() } : {}),
    },
  });
}

export async function remove(id: string) {
  await findOne(id);
  return prisma().unidadeMedida.delete({ where: { id } });
}
