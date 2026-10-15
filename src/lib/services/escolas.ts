import { notFound } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import type { z } from "zod";
import type { createEscolaSchema, updateEscolaSchema } from "@/lib/schemas";

type CreateEscola = z.infer<typeof createEscolaSchema>;
type UpdateEscola = z.infer<typeof updateEscolaSchema>;

export function create(dto: CreateEscola) {
  return prisma().escola.create({
    data: {
      nome: dto.nome.trim(),
      observacao: dto.observacao?.trim() || null,
    },
  });
}

export function findAll() {
  return prisma().escola.findMany({ orderBy: { nome: "asc" } });
}

export async function findOne(id: string) {
  const escola = await prisma().escola.findUnique({ where: { id } });
  if (!escola) {
    throw notFound("Escola não encontrada");
  }
  return escola;
}

export async function update(id: string, dto: UpdateEscola) {
  await findOne(id);
  return prisma().escola.update({
    where: { id },
    data: {
      ...(dto.nome !== undefined ? { nome: dto.nome.trim() } : {}),
      ...(dto.observacao !== undefined
        ? { observacao: dto.observacao?.trim() || null }
        : {}),
    },
  });
}

export async function remove(id: string) {
  await findOne(id);
  return prisma().escola.delete({ where: { id } });
}
