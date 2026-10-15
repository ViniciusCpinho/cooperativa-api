import { decimalToNumberRequired } from "@/lib/decimal";
import { notFound } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import type { z } from "zod";
import type { createPrecoSchema, updatePrecoSchema } from "@/lib/schemas";

type CreatePreco = z.infer<typeof createPrecoSchema>;
type UpdatePreco = z.infer<typeof updatePrecoSchema>;

export async function create(dto: CreatePreco) {
  const conteudo = await prisma().conteudo.findUnique({
    where: { id: dto.conteudoId },
  });
  if (!conteudo) {
    throw notFound("Conteúdo não encontrado");
  }
  const preco = await prisma().precoVigente.create({
    data: {
      conteudoId: dto.conteudoId,
      valorUnitario: dto.valorUnitario,
      vigenteDe: new Date(dto.vigenteDe),
      vigenteAte: dto.vigenteAte ? new Date(dto.vigenteAte) : null,
    },
    include: { conteudo: true },
  });
  return serialize(preco);
}

export async function findAll(conteudoId?: string) {
  const precos = await prisma().precoVigente.findMany({
    where: conteudoId ? { conteudoId } : undefined,
    include: { conteudo: true },
    orderBy: [{ conteudo: { nome: "asc" } }, { vigenteDe: "desc" }],
  });
  return precos.map((preco) => serialize(preco));
}

export async function findOne(id: string) {
  const preco = await prisma().precoVigente.findUnique({
    where: { id },
    include: { conteudo: true },
  });
  if (!preco) {
    throw notFound("Preço não encontrado");
  }
  return serialize(preco);
}

export async function update(id: string, dto: UpdatePreco) {
  await findOne(id);
  const preco = await prisma().precoVigente.update({
    where: { id },
    data: {
      ...(dto.valorUnitario !== undefined
        ? { valorUnitario: dto.valorUnitario }
        : {}),
      ...(dto.vigenteDe !== undefined ? { vigenteDe: new Date(dto.vigenteDe) } : {}),
      ...(dto.vigenteAte !== undefined
        ? { vigenteAte: dto.vigenteAte ? new Date(dto.vigenteAte) : null }
        : {}),
    },
    include: { conteudo: true },
  });
  return serialize(preco);
}

export async function remove(id: string) {
  await findOne(id);
  return prisma().precoVigente.delete({ where: { id } });
}

export async function precoNaData(conteudoId: string, data: Date) {
  return prisma().precoVigente.findFirst({
    where: {
      conteudoId,
      vigenteDe: { lte: data },
      OR: [{ vigenteAte: null }, { vigenteAte: { gte: data } }],
    },
    orderBy: { vigenteDe: "desc" },
  });
}

function serialize(preco: {
  id: string;
  conteudoId: string;
  valorUnitario: { toString(): string };
  vigenteDe: Date;
  vigenteAte: Date | null;
  createdAt: Date;
  updatedAt: Date;
  conteudo: unknown;
}) {
  return {
    ...preco,
    valorUnitario: decimalToNumberRequired(preco.valorUnitario),
  };
}
