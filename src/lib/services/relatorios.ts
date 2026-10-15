import { StatusEntrega } from "@/generated/prisma/client";
import { decimalToNumberRequired } from "@/lib/decimal";
import { badRequest } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function entregas(periodo?: string, de?: string, ate?: string) {
  const { inicio, fim } = resolverPeriodo(periodo, de, ate);

  const agrupado = await prisma().itemEntrega.groupBy({
    by: ["conteudoId", "unidadeMedidaId"],
    where: {
      entrega: {
        status: StatusEntrega.CONFIRMADA,
        data: { gte: inicio, lte: fim },
      },
    },
    _sum: { quantidade: true },
  });

  const conteudoIds = [...new Set(agrupado.map((linha) => linha.conteudoId))];
  const unidadeIds = [...new Set(agrupado.map((linha) => linha.unidadeMedidaId))];

  const [conteudos, unidades] = await Promise.all([
    prisma().conteudo.findMany({ where: { id: { in: conteudoIds } } }),
    prisma().unidadeMedida.findMany({ where: { id: { in: unidadeIds } } }),
  ]);
  const conteudoPorId = new Map(conteudos.map((conteudo) => [conteudo.id, conteudo]));
  const unidadePorId = new Map(unidades.map((unidade) => [unidade.id, unidade]));

  const totais = agrupado
    .map((linha) => {
      const conteudo = conteudoPorId.get(linha.conteudoId);
      const unidade = unidadePorId.get(linha.unidadeMedidaId);
      return {
        conteudoId: linha.conteudoId,
        conteudoNome: conteudo?.nome ?? "Desconhecido",
        unidadeMedidaId: linha.unidadeMedidaId,
        unidadeSigla: unidade?.sigla ?? "",
        unidadeNome: unidade?.nome ?? "",
        quantidade: decimalToNumberRequired(linha._sum.quantidade ?? 0),
      };
    })
    .sort((a, b) => a.conteudoNome.localeCompare(b.conteudoNome, "pt-BR"));

  return { de: inicio, ate: fim, totais };
}

function resolverPeriodo(periodo?: string, de?: string, ate?: string) {
  if (de && ate) {
    const inicio = new Date(de);
    const fim = new Date(ate);
    if (Number.isNaN(inicio.getTime()) || Number.isNaN(fim.getTime())) {
      throw badRequest("Datas de e ate inválidas");
    }
    if (fim < inicio) {
      throw badRequest("A data final deve ser posterior à inicial");
    }
    return { inicio, fim };
  }

  const dias = periodo === "30" ? 30 : periodo === "90" ? 90 : 15;
  if (periodo && !["15", "30", "90"].includes(periodo)) {
    throw badRequest("Período deve ser 15, 30 ou 90, ou informe de e ate");
  }

  const fim = new Date();
  const inicio = new Date();
  inicio.setUTCDate(inicio.getUTCDate() - dias);
  inicio.setUTCHours(0, 0, 0, 0);
  return { inicio, fim };
}
