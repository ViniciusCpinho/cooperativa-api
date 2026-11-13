import { decimalToNumberRequired } from "@/lib/decimal";
import { badRequest, notFound } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { StatusEntrega, StatusPedido } from "@/generated/prisma/client";
import type { z } from "zod";
import type {
  createAlocacaoSchema,
  createCicloSchema,
  updateCicloSchema,
} from "@/lib/schemas";

type CreateCiclo = z.infer<typeof createCicloSchema>;
type UpdateCiclo = z.infer<typeof updateCicloSchema>;
type CreateAlocacao = z.infer<typeof createAlocacaoSchema>;

const alocacaoInclude = {
  conteudo: { include: { unidadePadrao: true } },
  produtor: true,
} as const;

export function create(dto: CreateCiclo) {
  const inicio = new Date(dto.inicio);
  const fim = new Date(dto.fim);
  if (fim < inicio) {
    throw badRequest("A data final deve ser posterior à inicial");
  }
  return prisma().ciclo.create({
    data: { nome: dto.nome.trim(), inicio, fim },
    include: { alocacoes: { include: alocacaoInclude } },
  });
}

export function findAll() {
  return prisma().ciclo.findMany({
    include: { alocacoes: { include: alocacaoInclude } },
    orderBy: { inicio: "desc" },
  });
}

export async function findOne(id: string) {
  const ciclo = await prisma().ciclo.findUnique({
    where: { id },
    include: { alocacoes: { include: alocacaoInclude } },
  });
  if (!ciclo) {
    throw notFound("Ciclo não encontrado");
  }
  return ciclo;
}

export async function demanda(id: string) {
  await findOne(id);

  const [previstoAgg, realizadoAgg, itemPedido, itemEntrega] = await Promise.all([
    prisma().itemPedido.aggregate({
      where: { pedido: { cicloId: id, status: StatusPedido.LANCADO } },
      _sum: { quantidade: true },
    }),
    prisma().itemEntrega.aggregate({
      where: {
        entrega: { cicloId: id, status: StatusEntrega.CONFIRMADA },
      },
      _sum: { quantidade: true },
    }),
    prisma().itemPedido.findFirst({
      where: { pedido: { cicloId: id, status: StatusPedido.LANCADO } },
      include: { unidadeMedida: true },
    }),
    prisma().itemEntrega.findFirst({
      where: {
        entrega: { cicloId: id, status: StatusEntrega.CONFIRMADA },
      },
      include: { unidadeMedida: true },
    }),
  ]);

  return {
    previsto: decimalToNumberRequired(previstoAgg._sum.quantidade ?? 0),
    realizado: decimalToNumberRequired(realizadoAgg._sum.quantidade ?? 0),
    unidadeSigla:
      itemPedido?.unidadeMedida.sigla ?? itemEntrega?.unidadeMedida.sigla ?? "Kg",
  };
}

export async function update(id: string, dto: UpdateCiclo) {
  const atual = await findOne(id);
  const inicio = dto.inicio ? new Date(dto.inicio) : atual.inicio;
  const fim = dto.fim ? new Date(dto.fim) : atual.fim;
  if (fim < inicio) {
    throw badRequest("A data final deve ser posterior à inicial");
  }
  return prisma().ciclo.update({
    where: { id },
    data: {
      ...(dto.nome !== undefined ? { nome: dto.nome.trim() } : {}),
      ...(dto.inicio !== undefined ? { inicio } : {}),
      ...(dto.fim !== undefined ? { fim } : {}),
      ...(dto.status !== undefined ? { status: dto.status } : {}),
    },
    include: { alocacoes: { include: alocacaoInclude } },
  });
}

export async function remove(id: string) {
  await findOne(id);
  return prisma().ciclo.delete({ where: { id } });
}

export async function criarAlocacao(cicloId: string, dto: CreateAlocacao) {
  const ciclo = await findOne(cicloId);
  if (ciclo.status !== "ABERTO") {
    throw badRequest("Só é possível alocar em ciclo aberto");
  }
  const conteudo = await prisma().conteudo.findUnique({
    where: { id: dto.conteudoId },
  });
  if (!conteudo) {
    throw notFound("Conteúdo não encontrado");
  }
  const produtor = await prisma().produtor.findUnique({
    where: { id: dto.produtorId },
  });
  if (!produtor) {
    throw notFound("Produtor não encontrado");
  }
  await garantirParUnico(cicloId, dto.conteudoId, dto.produtorId);
  return prisma().alocacaoCiclo.create({
    data: {
      cicloId,
      conteudoId: dto.conteudoId,
      produtorId: dto.produtorId,
    },
    include: alocacaoInclude,
  });
}

export async function atualizarAlocacao(
  cicloId: string,
  alocacaoId: string,
  dto: CreateAlocacao,
) {
  const ciclo = await findOne(cicloId);
  if (ciclo.status !== "ABERTO") {
    throw badRequest("Só é possível alterar alocação em ciclo aberto");
  }
  const alocacao = await prisma().alocacaoCiclo.findFirst({
    where: { id: alocacaoId, cicloId },
  });
  if (!alocacao) {
    throw notFound("Alocação não encontrada neste ciclo");
  }
  const conteudo = await prisma().conteudo.findUnique({
    where: { id: dto.conteudoId },
  });
  if (!conteudo) {
    throw notFound("Conteúdo não encontrado");
  }
  const produtor = await prisma().produtor.findUnique({
    where: { id: dto.produtorId },
  });
  if (!produtor) {
    throw notFound("Produtor não encontrado");
  }
  await garantirParUnico(cicloId, dto.conteudoId, dto.produtorId, alocacaoId);
  return prisma().alocacaoCiclo.update({
    where: { id: alocacaoId },
    data: { conteudoId: dto.conteudoId, produtorId: dto.produtorId },
    include: alocacaoInclude,
  });
}

async function garantirParUnico(
  cicloId: string,
  conteudoId: string,
  produtorId: string,
  ignorarId?: string,
) {
  const existente = await prisma().alocacaoCiclo.findFirst({
    where: {
      cicloId,
      conteudoId,
      produtorId,
      ...(ignorarId ? { id: { not: ignorarId } } : {}),
    },
  });
  if (existente) {
    throw badRequest("Este produto já está alocado a este produtor neste ciclo");
  }
}

export async function removerAlocacao(cicloId: string, alocacaoId: string) {
  await findOne(cicloId);
  const alocacao = await prisma().alocacaoCiclo.findFirst({
    where: { id: alocacaoId, cicloId },
  });
  if (!alocacao) {
    throw notFound("Alocação não encontrada neste ciclo");
  }
  return prisma().alocacaoCiclo.delete({ where: { id: alocacaoId } });
}
