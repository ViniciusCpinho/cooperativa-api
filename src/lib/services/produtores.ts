import { notFound } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import type { z } from "zod";
import type {
  createProdutorSchema,
  updateProdutorSchema,
  vincularConteudoSchema,
} from "@/lib/schemas";

type CreateProdutor = z.infer<typeof createProdutorSchema>;
type UpdateProdutor = z.infer<typeof updateProdutorSchema>;
type VincularConteudo = z.infer<typeof vincularConteudoSchema>;

const include = {
  conteudos: { include: { conteudo: { include: { unidadePadrao: true } } } },
} as const;

export function create(dto: CreateProdutor) {
  return prisma().produtor.create({
    data: { nome: dto.nome.trim() },
    include,
  });
}

export function findAll() {
  return prisma().produtor.findMany({
    include,
    orderBy: { nome: "asc" },
  });
}

export async function findOne(id: string) {
  const produtor = await prisma().produtor.findUnique({
    where: { id },
    include,
  });
  if (!produtor) {
    throw notFound("Produtor não encontrado");
  }
  return produtor;
}

export async function update(id: string, dto: UpdateProdutor) {
  await findOne(id);
  return prisma().produtor.update({
    where: { id },
    data: {
      ...(dto.nome !== undefined ? { nome: dto.nome.trim() } : {}),
    },
    include,
  });
}

export async function remove(id: string) {
  await findOne(id);
  return prisma().produtor.delete({ where: { id } });
}

export async function vincularConteudo(id: string, dto: VincularConteudo) {
  await findOne(id);
  const conteudo = await prisma().conteudo.findUnique({
    where: { id: dto.conteudoId },
  });
  if (!conteudo) {
    throw notFound("Conteúdo não encontrado");
  }
  return prisma().produtorConteudo.create({
    data: { produtorId: id, conteudoId: dto.conteudoId },
    include: { conteudo: true },
  });
}

export async function desvincularConteudo(id: string, conteudoId: string) {
  await findOne(id);
  const vinculo = await prisma().produtorConteudo.findUnique({
    where: { produtorId_conteudoId: { produtorId: id, conteudoId } },
  });
  if (!vinculo) {
    throw notFound("Vínculo produtor-conteúdo não encontrado");
  }
  return prisma().produtorConteudo.delete({ where: { id: vinculo.id } });
}
