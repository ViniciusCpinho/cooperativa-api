import { Prisma } from "@/generated/prisma/client";
import { decimalToNumber, decimalToNumberRequired } from "@/lib/decimal";
import { badRequest, notFound } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import type { z } from "zod";
import type { createEntregaSchema } from "@/lib/schemas";
import * as pedidos from "@/lib/services/pedidos";
import * as precos from "@/lib/services/precos";

type CreateEntrega = z.infer<typeof createEntregaSchema>;

const entregaInclude = {
  produtor: true,
  ciclo: true,
  recibo: true,
  itens: { include: { conteudo: true, unidadeMedida: true } },
} as const;

export async function conferencia(produtorId: string, cicloId: string) {
  const previsto = await pedidos.listaDoProdutor(cicloId, produtorId);
  const entregas = await prisma().entrega.findMany({
    where: { produtorId, cicloId },
    include: entregaInclude,
    orderBy: { data: "desc" },
  });

  return {
    previsto,
    entregasRealizadas: entregas.map((entrega) => serializeEntrega(entrega)),
  };
}

export async function create(dto: CreateEntrega) {
  await ensureParticipantes(dto);
  const data = dto.data ? new Date(dto.data) : new Date();
  const { itensCalculados, totalGeral } = await montarItens(dto, data);

  const entrega = await prisma().$transaction(async (tx: Prisma.TransactionClient) => {
    const criada = await tx.entrega.create({
      data: {
        produtorId: dto.produtorId,
        cicloId: dto.cicloId,
        data,
        itens: {
          create: itensCalculados.map((item) => ({
            conteudoId: item.conteudoId,
            unidadeMedidaId: item.unidadeMedidaId,
            quantidade: item.quantidade,
            peso: item.peso,
            valorUnitario: item.valorUnitario,
            valorTotal: item.valorTotal,
          })),
        },
      },
    });
    await tx.recibo.create({
      data: { entregaId: criada.id, totalGeral },
    });
    return tx.entrega.findUniqueOrThrow({
      where: { id: criada.id },
      include: entregaInclude,
    });
  });

  return serializeEntrega(entrega);
}

export async function findAll(cicloId?: string, produtorId?: string, limit = 20) {
  const take = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const entregas = await prisma().entrega.findMany({
    where: {
      ...(cicloId ? { cicloId } : {}),
      ...(produtorId ? { produtorId } : {}),
    },
    include: entregaInclude,
    orderBy: [{ data: "desc" }, { createdAt: "desc" }],
    take,
  });
  return entregas.map((entrega) => serializeEntrega(entrega));
}

export async function findOne(id: string) {
  const entrega = await prisma().entrega.findUnique({
    where: { id },
    include: entregaInclude,
  });
  if (!entrega) {
    throw notFound("Entrega não encontrada");
  }
  return serializeEntrega(entrega);
}

export async function update(id: string, dto: CreateEntrega) {
  const atual = await prisma().entrega.findUnique({
    where: { id },
    include: { recibo: true },
  });
  if (!atual) {
    throw notFound("Entrega não encontrada");
  }
  await ensureParticipantes(dto);
  const data = dto.data ? new Date(dto.data) : atual.data;
  const { itensCalculados, totalGeral } = await montarItens(dto, data);

  const entrega = await prisma().$transaction(async (tx: Prisma.TransactionClient) => {
    await tx.itemEntrega.deleteMany({ where: { entregaId: id } });
    await tx.entrega.update({
      where: { id },
      data: {
        produtorId: dto.produtorId,
        cicloId: dto.cicloId,
        data,
        itens: {
          create: itensCalculados.map((item) => ({
            conteudoId: item.conteudoId,
            unidadeMedidaId: item.unidadeMedidaId,
            quantidade: item.quantidade,
            peso: item.peso,
            valorUnitario: item.valorUnitario,
            valorTotal: item.valorTotal,
          })),
        },
      },
    });
    if (atual.recibo) {
      await tx.recibo.update({
        where: { id: atual.recibo.id },
        data: { totalGeral },
      });
    } else {
      await tx.recibo.create({ data: { entregaId: id, totalGeral } });
    }
    return tx.entrega.findUniqueOrThrow({
      where: { id },
      include: entregaInclude,
    });
  });

  return serializeEntrega(entrega);
}

export async function remove(id: string) {
  const atual = await prisma().entrega.findUnique({ where: { id } });
  if (!atual) {
    throw notFound("Entrega não encontrada");
  }
  await prisma().entrega.delete({ where: { id } });
}

export async function findRecibo(reciboId: string) {
  const recibo = await prisma().recibo.findUnique({
    where: { id: reciboId },
    include: {
      entrega: {
        include: {
          produtor: true,
          itens: { include: { conteudo: true, unidadeMedida: true } },
        },
      },
    },
  });
  if (!recibo) {
    throw notFound("Recibo não encontrado");
  }
  return {
    reciboId: recibo.id,
    produtorNome: recibo.entrega.produtor.nome,
    data: recibo.entrega.data,
    itens: recibo.entrega.itens.map((item) => ({
      conteudoNome: item.conteudo.nome,
      quantidade: decimalToNumberRequired(item.quantidade),
      unidadeSigla: item.unidadeMedida.sigla,
      peso: decimalToNumber(item.peso),
      valorUnitario: decimalToNumberRequired(item.valorUnitario),
      valorTotal: decimalToNumberRequired(item.valorTotal),
    })),
    totalGeral: decimalToNumberRequired(recibo.totalGeral),
  };
}

async function ensureParticipantes(dto: CreateEntrega) {
  const [produtor, ciclo] = await Promise.all([
    prisma().produtor.findUnique({ where: { id: dto.produtorId } }),
    prisma().ciclo.findUnique({ where: { id: dto.cicloId } }),
  ]);
  if (!produtor) {
    throw notFound("Produtor não encontrado");
  }
  if (!ciclo) {
    throw notFound("Ciclo não encontrado");
  }
}

async function montarItens(dto: CreateEntrega, data: Date) {
  const conteudoIds = [...new Set(dto.itens.map((item) => item.conteudoId))];
  const unidadeIds = [...new Set(dto.itens.map((item) => item.unidadeMedidaId))];

  const [conteudos, unidades] = await Promise.all([
    prisma().conteudo.findMany({ where: { id: { in: conteudoIds } } }),
    prisma().unidadeMedida.findMany({ where: { id: { in: unidadeIds } } }),
  ]);
  if (conteudos.length !== conteudoIds.length) {
    throw badRequest("Um ou mais conteúdos não estão cadastrados");
  }
  if (unidades.length !== unidadeIds.length) {
    throw badRequest("Uma ou mais unidades não estão cadastradas");
  }

  const conteudoPorId = new Map(conteudos.map((conteudo) => [conteudo.id, conteudo]));
  const itensCalculados: Array<{
    conteudoId: string;
    unidadeMedidaId: string;
    quantidade: number;
    peso: number | null;
    valorUnitario: number;
    valorTotal: number;
  }> = [];

  for (const item of dto.itens) {
    const conteudo = conteudoPorId.get(item.conteudoId)!;
    if (conteudo.requerPeso && (item.peso === undefined || item.peso === null)) {
      throw badRequest(`O conteúdo "${conteudo.nome}" exige peso na conferência`);
    }
    const preco = await precos.precoNaData(item.conteudoId, data);
    if (!preco) {
      throw badRequest(
        `Não há preço vigente para "${conteudo.nome}" na data da entrega`,
      );
    }
    const valorUnitario = decimalToNumberRequired(preco.valorUnitario);
    const base = conteudo.requerPeso && item.peso != null ? item.peso : item.quantidade;
    const valorTotal = Number((base * valorUnitario).toFixed(2));
    itensCalculados.push({
      conteudoId: item.conteudoId,
      unidadeMedidaId: item.unidadeMedidaId,
      quantidade: item.quantidade,
      peso: item.peso ?? null,
      valorUnitario,
      valorTotal,
    });
  }

  const totalGeral = Number(
    itensCalculados.reduce((acc, item) => acc + item.valorTotal, 0).toFixed(2),
  );
  return { itensCalculados, totalGeral };
}

function serializeEntrega(entrega: {
  itens: Array<{
    quantidade: { toString(): string };
    peso: { toString(): string } | null;
    valorUnitario: { toString(): string };
    valorTotal: { toString(): string };
  }>;
  recibo: { totalGeral: { toString(): string } } | null;
}) {
  return {
    ...entrega,
    itens: entrega.itens.map((item) => ({
      ...item,
      quantidade: decimalToNumberRequired(item.quantidade),
      peso: decimalToNumber(item.peso),
      valorUnitario: decimalToNumberRequired(item.valorUnitario),
      valorTotal: decimalToNumberRequired(item.valorTotal),
    })),
    recibo: entrega.recibo
      ? {
          ...entrega.recibo,
          totalGeral: decimalToNumberRequired(entrega.recibo.totalGeral),
        }
      : null,
  };
}
