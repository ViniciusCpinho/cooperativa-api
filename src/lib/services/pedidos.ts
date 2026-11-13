import { StatusPedido } from "@/generated/prisma/client";
import { decimalToNumberRequired } from "@/lib/decimal";
import { badRequest, notFound } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import type { z } from "zod";
import type { createPedidoSchema } from "@/lib/schemas";

type CreatePedido = z.infer<typeof createPedidoSchema>;

const itemInclude = {
  conteudo: true,
  unidadeMedida: true,
  produtor: true,
} as const;

const pedidoInclude = {
  escola: true,
  ciclo: true,
  itens: { include: itemInclude },
} as const;

export async function create(dto: CreatePedido) {
  const { conteudoPorId, produtorPorItem } = await validarPedido(dto);

  const pedido = await prisma().pedido.create({
    data: {
      escolaId: dto.escolaId,
      cicloId: dto.cicloId,
      dataEntrega: dto.dataEntrega ? new Date(dto.dataEntrega) : null,
      observacao: dto.observacao?.trim() || null,
      itens: {
        create: itensComProdutor(dto, conteudoPorId, produtorPorItem),
      },
    },
    include: pedidoInclude,
  });

  return serializePedido(pedido);
}

export async function update(id: string, dto: CreatePedido) {
  const atual = await prisma().pedido.findUnique({ where: { id } });
  if (!atual) {
    throw notFound("Pedido não encontrado");
  }
  if (atual.status !== StatusPedido.LANCADO) {
    throw badRequest("Só é possível editar um pedido lançado");
  }

  const { conteudoPorId, produtorPorItem } = await validarPedido(dto);
  const pedido = await prisma().$transaction(async (tx) => {
    await tx.itemPedido.deleteMany({ where: { pedidoId: id } });
    return tx.pedido.update({
      where: { id },
      data: {
        escolaId: dto.escolaId,
        cicloId: dto.cicloId,
        dataEntrega: dto.dataEntrega ? new Date(dto.dataEntrega) : null,
        observacao: dto.observacao?.trim() || null,
        itens: {
          create: itensComProdutor(dto, conteudoPorId, produtorPorItem),
        },
      },
      include: pedidoInclude,
    });
  });
  return serializePedido(pedido);
}

export async function remove(id: string) {
  const atual = await prisma().pedido.findUnique({ where: { id } });
  if (!atual) {
    throw notFound("Pedido não encontrado");
  }
  if (atual.status !== StatusPedido.CANCELADO) {
    throw badRequest("Cancele o pedido antes de excluir");
  }
  await prisma().pedido.delete({ where: { id } });
}

export async function findAll(cicloId?: string, escolaId?: string) {
  const pedidos = await prisma().pedido.findMany({
    where: {
      ...(cicloId ? { cicloId } : {}),
      ...(escolaId ? { escolaId } : {}),
    },
    include: pedidoInclude,
    orderBy: { createdAt: "desc" },
  });
  return pedidos.map((pedido) => serializePedido(pedido));
}

export async function findOne(id: string) {
  const pedido = await prisma().pedido.findUnique({
    where: { id },
    include: pedidoInclude,
  });
  if (!pedido) {
    throw notFound("Pedido não encontrado");
  }
  return serializePedido(pedido);
}

export async function cancelar(id: string) {
  await findOne(id);
  const pedido = await prisma().pedido.update({
    where: { id },
    data: { status: StatusPedido.CANCELADO },
    include: pedidoInclude,
  });
  return serializePedido(pedido);
}

export async function listaDoProdutor(cicloId: string, produtorId: string) {
  const [ciclo, produtor] = await Promise.all([
    prisma().ciclo.findUnique({ where: { id: cicloId } }),
    prisma().produtor.findUnique({ where: { id: produtorId } }),
  ]);
  if (!ciclo) {
    throw notFound("Ciclo não encontrado");
  }
  if (!produtor) {
    throw notFound("Produtor não encontrado");
  }

  const itens = await prisma().itemPedido.findMany({
    where: {
      produtorId,
      pedido: { cicloId, status: StatusPedido.LANCADO },
    },
    include: {
      conteudo: true,
      unidadeMedida: true,
      pedido: { include: { escola: true } },
    },
    orderBy: [{ pedido: { escola: { nome: "asc" } } }, { conteudo: { nome: "asc" } }],
  });

  const porEscola = new Map<
    string,
    {
      escolaId: string;
      escolaNome: string;
      itens: Array<{
        itemId: string;
        conteudoId: string;
        conteudoNome: string;
        quantidade: number;
        unidadeSigla: string;
        unidadeNome: string;
        requerPeso: boolean;
      }>;
    }
  >();

  for (const item of itens) {
    const escolaId = item.pedido.escolaId;
    if (!porEscola.has(escolaId)) {
      porEscola.set(escolaId, {
        escolaId,
        escolaNome: item.pedido.escola.nome,
        itens: [],
      });
    }
    porEscola.get(escolaId)!.itens.push({
      itemId: item.id,
      conteudoId: item.conteudoId,
      conteudoNome: item.conteudo.nome,
      quantidade: decimalToNumberRequired(item.quantidade),
      unidadeSigla: item.unidadeMedida.sigla,
      unidadeNome: item.unidadeMedida.nome,
      requerPeso: item.requerPeso,
    });
  }

  return {
    ciclo: { id: ciclo.id, nome: ciclo.nome, inicio: ciclo.inicio, fim: ciclo.fim },
    produtor: { id: produtor.id, nome: produtor.nome },
    escolas: [...porEscola.values()],
  };
}

export async function produtoresComItens(cicloId: string) {
  await ensureCiclo(cicloId);
  const grupos = await prisma().itemPedido.groupBy({
    by: ["produtorId"],
    where: { pedido: { cicloId, status: StatusPedido.LANCADO } },
  });
  return prisma().produtor.findMany({
    where: { id: { in: grupos.map((grupo) => grupo.produtorId) } },
    orderBy: { nome: "asc" },
  });
}

async function validarPedido(dto: CreatePedido) {
  const [escola, ciclo] = await Promise.all([
    prisma().escola.findUnique({ where: { id: dto.escolaId } }),
    prisma().ciclo.findUnique({ where: { id: dto.cicloId } }),
  ]);
  if (!escola) {
    throw notFound("Escola não encontrada");
  }
  if (!ciclo) {
    throw notFound("Ciclo não encontrado");
  }
  if (ciclo.status !== "ABERTO") {
    throw badRequest("O ciclo precisa estar aberto para lançar pedidos");
  }

  const conteudoIds = [...new Set(dto.itens.map((item) => item.conteudoId))];
  const unidadeIds = [...new Set(dto.itens.map((item) => item.unidadeMedidaId))];

  const [conteudos, unidades, alocacoes] = await Promise.all([
    prisma().conteudo.findMany({ where: { id: { in: conteudoIds } } }),
    prisma().unidadeMedida.findMany({ where: { id: { in: unidadeIds } } }),
    prisma().alocacaoCiclo.findMany({
      where: { cicloId: dto.cicloId, conteudoId: { in: conteudoIds } },
    }),
  ]);

  if (conteudos.length !== conteudoIds.length) {
    throw badRequest("Um ou mais conteúdos não estão cadastrados");
  }
  if (unidades.length !== unidadeIds.length) {
    throw badRequest("Uma ou mais unidades de medida não estão cadastradas");
  }

  const conteudoPorId = new Map(conteudos.map((conteudo) => [conteudo.id, conteudo]));
  const produtoresPorConteudo = new Map<string, string[]>();
  for (const alocacao of alocacoes) {
    const atuais = produtoresPorConteudo.get(alocacao.conteudoId) ?? [];
    atuais.push(alocacao.produtorId);
    produtoresPorConteudo.set(alocacao.conteudoId, atuais);
  }

  const produtorPorItem = dto.itens.map((item) =>
    resolverProdutor(item, conteudoPorId, produtoresPorConteudo),
  );

  return { conteudoPorId, produtorPorItem };
}

function resolverProdutor(
  item: { conteudoId: string; produtorId?: string },
  conteudoPorId: Map<string, { nome: string }>,
  produtoresPorConteudo: Map<string, string[]>,
) {
  const nome = conteudoPorId.get(item.conteudoId)?.nome ?? "produto";
  const produtores = produtoresPorConteudo.get(item.conteudoId) ?? [];
  if (produtores.length === 0) {
    throw badRequest(`O produto "${nome}" não tem produtor alocado neste ciclo`);
  }
  if (!item.produtorId) {
    if (produtores.length === 1) {
      return produtores[0];
    }
    throw badRequest(
      `O produto "${nome}" tem mais de um produtor neste ciclo. Escolha o produtor.`,
    );
  }
  if (!produtores.includes(item.produtorId)) {
    throw badRequest(`O produtor escolhido não entrega o produto "${nome}" neste ciclo`);
  }
  return item.produtorId;
}

function itensComProdutor(
  dto: CreatePedido,
  conteudoPorId: Map<string, { requerPeso: boolean }>,
  produtorPorItem: string[],
) {
  return dto.itens.map((item, index) => {
    const conteudo = conteudoPorId.get(item.conteudoId)!;
    return {
      conteudoId: item.conteudoId,
      unidadeMedidaId: item.unidadeMedidaId,
      produtorId: produtorPorItem[index]!,
      quantidade: item.quantidade,
      requerPeso: item.requerPeso ?? conteudo.requerPeso,
    };
  });
}

async function ensureCiclo(id: string) {
  const ciclo = await prisma().ciclo.findUnique({ where: { id } });
  if (!ciclo) {
    throw notFound("Ciclo não encontrado");
  }
  return ciclo;
}

function serializePedido<
  T extends { itens: Array<{ quantidade: { toString(): string } }> },
>(pedido: T) {
  return {
    ...pedido,
    itens: pedido.itens.map((item) => ({
      ...item,
      quantidade: decimalToNumberRequired(item.quantidade),
    })),
  };
}
