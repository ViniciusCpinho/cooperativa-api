import { z } from "zod";

const texto = (min: number, max: number) =>
  z.string().min(min, `Informe de ${min} a ${max} caracteres`).max(max);

const dataIso = z
  .string()
  .refine((value) => !Number.isNaN(Date.parse(value)), "Data inválida");

export const createUnidadeSchema = z
  .object({
    nome: texto(1, 80),
    sigla: texto(1, 20),
  })
  .strict();

export const updateUnidadeSchema = z
  .object({
    nome: texto(1, 80).optional(),
    sigla: texto(1, 20).optional(),
  })
  .strict();

const contatoEscola = {
  endereco: z.string().max(300).nullish(),
  telefone: z.string().max(30).nullish(),
  diretor: z.string().max(120).nullish(),
};

export const createEscolaSchema = z
  .object({
    nome: texto(1, 200),
    ...contatoEscola,
    observacao: z.string().max(1000).nullish(),
  })
  .strict();

export const updateEscolaSchema = z
  .object({
    nome: texto(1, 200).optional(),
    endereco: z.string().max(300).nullable().optional(),
    telefone: z.string().max(30).nullable().optional(),
    diretor: z.string().max(120).nullable().optional(),
    observacao: z.string().max(1000).nullable().optional(),
  })
  .strict();

export const createConteudoSchema = z
  .object({
    nome: texto(1, 200),
    unidadePadraoId: z.string().min(1),
    requerPeso: z.boolean().optional(),
  })
  .strict();

export const updateConteudoSchema = z
  .object({
    nome: texto(1, 200).optional(),
    unidadePadraoId: z.string().min(1).optional(),
    requerPeso: z.boolean().optional(),
  })
  .strict();

export const createProdutorSchema = z
  .object({
    nome: texto(1, 200),
  })
  .strict();

export const updateProdutorSchema = z
  .object({
    nome: texto(1, 200).optional(),
  })
  .strict();

export const vincularConteudoSchema = z
  .object({
    conteudoId: z.string().min(1),
  })
  .strict();

export const createPrecoSchema = z
  .object({
    conteudoId: z.string().min(1),
    valorUnitario: z.coerce.number().min(0),
    vigenteDe: dataIso,
    vigenteAte: dataIso.nullish(),
  })
  .strict();

export const updatePrecoSchema = z
  .object({
    valorUnitario: z.coerce.number().min(0).optional(),
    vigenteDe: dataIso.optional(),
    vigenteAte: dataIso.nullable().optional(),
  })
  .strict();

export const createCicloSchema = z
  .object({
    nome: texto(1, 120),
    inicio: dataIso,
    fim: dataIso,
  })
  .strict();

export const updateCicloSchema = z
  .object({
    nome: texto(1, 120).optional(),
    inicio: dataIso.optional(),
    fim: dataIso.optional(),
    status: z.enum(["ABERTO", "FECHADO"]).optional(),
  })
  .strict();

export const createAlocacaoSchema = z
  .object({
    conteudoId: z.string().min(1),
    produtorId: z.string().min(1),
  })
  .strict();

const itemPedidoSchema = z
  .object({
    conteudoId: z.string().min(1),
    quantidade: z.coerce.number().min(0.001),
    unidadeMedidaId: z.string().min(1),
    produtorId: z.string().min(1).optional(),
    requerPeso: z.boolean().optional(),
  })
  .strict();

export const createPedidoSchema = z
  .object({
    escolaId: z.string().min(1),
    cicloId: z.string().min(1),
    dataEntrega: dataIso.optional(),
    observacao: z.string().nullish(),
    itens: z.array(itemPedidoSchema).min(1),
  })
  .strict();

const itemEntregaSchema = z
  .object({
    conteudoId: z.string().min(1),
    unidadeMedidaId: z.string().min(1),
    quantidade: z.coerce.number().min(0),
    peso: z.number().min(0).nullish(),
  })
  .strict();

export const createEntregaSchema = z
  .object({
    produtorId: z.string().min(1),
    cicloId: z.string().min(1),
    data: dataIso.optional(),
    itens: z.array(itemEntregaSchema).min(1),
  })
  .strict();
