-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "RoleUsuario" AS ENUM ('OPERADOR');

-- CreateEnum
CREATE TYPE "StatusCiclo" AS ENUM ('ABERTO', 'FECHADO');

-- CreateEnum
CREATE TYPE "StatusPedido" AS ENUM ('LANCADO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "StatusEntrega" AS ENUM ('CONFIRMADA');

-- CreateTable
CREATE TABLE "Usuario" (
    "id" TEXT NOT NULL,
    "clerkUserId" TEXT NOT NULL,
    "email" TEXT,
    "nome" TEXT,
    "role" "RoleUsuario" NOT NULL DEFAULT 'OPERADOR',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UnidadeMedida" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "sigla" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UnidadeMedida_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Escola" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT,
    "observacao" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Escola_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Conteudo" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "unidadePadraoId" TEXT NOT NULL,
    "requerPeso" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Conteudo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Produtor" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "telefone" TEXT,
    "email" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Produtor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProdutorConteudo" (
    "id" TEXT NOT NULL,
    "produtorId" TEXT NOT NULL,
    "conteudoId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProdutorConteudo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ciclo" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "inicio" DATE NOT NULL,
    "fim" DATE NOT NULL,
    "status" "StatusCiclo" NOT NULL DEFAULT 'ABERTO',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Ciclo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AlocacaoCiclo" (
    "id" TEXT NOT NULL,
    "cicloId" TEXT NOT NULL,
    "conteudoId" TEXT NOT NULL,
    "produtorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AlocacaoCiclo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PrecoVigente" (
    "id" TEXT NOT NULL,
    "conteudoId" TEXT NOT NULL,
    "valorUnitario" DECIMAL(12,4) NOT NULL,
    "vigenteDe" DATE NOT NULL,
    "vigenteAte" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PrecoVigente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pedido" (
    "id" TEXT NOT NULL,
    "escolaId" TEXT NOT NULL,
    "cicloId" TEXT NOT NULL,
    "dataEntrega" DATE,
    "observacao" TEXT,
    "status" "StatusPedido" NOT NULL DEFAULT 'LANCADO',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ItemPedido" (
    "id" TEXT NOT NULL,
    "pedidoId" TEXT NOT NULL,
    "conteudoId" TEXT NOT NULL,
    "unidadeMedidaId" TEXT NOT NULL,
    "produtorId" TEXT NOT NULL,
    "quantidade" DECIMAL(12,3) NOT NULL,
    "requerPeso" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ItemPedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Entrega" (
    "id" TEXT NOT NULL,
    "produtorId" TEXT NOT NULL,
    "cicloId" TEXT NOT NULL,
    "data" DATE NOT NULL,
    "status" "StatusEntrega" NOT NULL DEFAULT 'CONFIRMADA',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Entrega_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ItemEntrega" (
    "id" TEXT NOT NULL,
    "entregaId" TEXT NOT NULL,
    "conteudoId" TEXT NOT NULL,
    "unidadeMedidaId" TEXT NOT NULL,
    "quantidade" DECIMAL(12,3) NOT NULL,
    "peso" DECIMAL(12,3),
    "valorUnitario" DECIMAL(12,4) NOT NULL,
    "valorTotal" DECIMAL(12,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ItemEntrega_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Recibo" (
    "id" TEXT NOT NULL,
    "entregaId" TEXT NOT NULL,
    "totalGeral" DECIMAL(12,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Recibo_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_clerkUserId_key" ON "Usuario"("clerkUserId");

-- CreateIndex
CREATE UNIQUE INDEX "UnidadeMedida_sigla_key" ON "UnidadeMedida"("sigla");

-- CreateIndex
CREATE INDEX "Escola_nome_idx" ON "Escola"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "Conteudo_nome_key" ON "Conteudo"("nome");

-- CreateIndex
CREATE INDEX "Conteudo_unidadePadraoId_idx" ON "Conteudo"("unidadePadraoId");

-- CreateIndex
CREATE INDEX "Produtor_nome_idx" ON "Produtor"("nome");

-- CreateIndex
CREATE INDEX "ProdutorConteudo_conteudoId_idx" ON "ProdutorConteudo"("conteudoId");

-- CreateIndex
CREATE UNIQUE INDEX "ProdutorConteudo_produtorId_conteudoId_key" ON "ProdutorConteudo"("produtorId", "conteudoId");

-- CreateIndex
CREATE INDEX "Ciclo_status_idx" ON "Ciclo"("status");

-- CreateIndex
CREATE INDEX "Ciclo_inicio_fim_idx" ON "Ciclo"("inicio", "fim");

-- CreateIndex
CREATE INDEX "AlocacaoCiclo_produtorId_idx" ON "AlocacaoCiclo"("produtorId");

-- CreateIndex
CREATE UNIQUE INDEX "AlocacaoCiclo_cicloId_conteudoId_key" ON "AlocacaoCiclo"("cicloId", "conteudoId");

-- CreateIndex
CREATE INDEX "PrecoVigente_conteudoId_vigenteDe_idx" ON "PrecoVigente"("conteudoId", "vigenteDe");

-- CreateIndex
CREATE INDEX "Pedido_cicloId_idx" ON "Pedido"("cicloId");

-- CreateIndex
CREATE INDEX "Pedido_escolaId_idx" ON "Pedido"("escolaId");

-- CreateIndex
CREATE INDEX "ItemPedido_pedidoId_idx" ON "ItemPedido"("pedidoId");

-- CreateIndex
CREATE INDEX "ItemPedido_produtorId_conteudoId_idx" ON "ItemPedido"("produtorId", "conteudoId");

-- CreateIndex
CREATE INDEX "Entrega_produtorId_cicloId_idx" ON "Entrega"("produtorId", "cicloId");

-- CreateIndex
CREATE INDEX "Entrega_data_idx" ON "Entrega"("data");

-- CreateIndex
CREATE INDEX "ItemEntrega_entregaId_idx" ON "ItemEntrega"("entregaId");

-- CreateIndex
CREATE INDEX "ItemEntrega_conteudoId_unidadeMedidaId_idx" ON "ItemEntrega"("conteudoId", "unidadeMedidaId");

-- CreateIndex
CREATE UNIQUE INDEX "Recibo_entregaId_key" ON "Recibo"("entregaId");

-- AddForeignKey
ALTER TABLE "Conteudo" ADD CONSTRAINT "Conteudo_unidadePadraoId_fkey" FOREIGN KEY ("unidadePadraoId") REFERENCES "UnidadeMedida"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProdutorConteudo" ADD CONSTRAINT "ProdutorConteudo_produtorId_fkey" FOREIGN KEY ("produtorId") REFERENCES "Produtor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProdutorConteudo" ADD CONSTRAINT "ProdutorConteudo_conteudoId_fkey" FOREIGN KEY ("conteudoId") REFERENCES "Conteudo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AlocacaoCiclo" ADD CONSTRAINT "AlocacaoCiclo_cicloId_fkey" FOREIGN KEY ("cicloId") REFERENCES "Ciclo"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AlocacaoCiclo" ADD CONSTRAINT "AlocacaoCiclo_conteudoId_fkey" FOREIGN KEY ("conteudoId") REFERENCES "Conteudo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AlocacaoCiclo" ADD CONSTRAINT "AlocacaoCiclo_produtorId_fkey" FOREIGN KEY ("produtorId") REFERENCES "Produtor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PrecoVigente" ADD CONSTRAINT "PrecoVigente_conteudoId_fkey" FOREIGN KEY ("conteudoId") REFERENCES "Conteudo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_escolaId_fkey" FOREIGN KEY ("escolaId") REFERENCES "Escola"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_cicloId_fkey" FOREIGN KEY ("cicloId") REFERENCES "Ciclo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemPedido" ADD CONSTRAINT "ItemPedido_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "Pedido"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemPedido" ADD CONSTRAINT "ItemPedido_conteudoId_fkey" FOREIGN KEY ("conteudoId") REFERENCES "Conteudo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemPedido" ADD CONSTRAINT "ItemPedido_unidadeMedidaId_fkey" FOREIGN KEY ("unidadeMedidaId") REFERENCES "UnidadeMedida"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemPedido" ADD CONSTRAINT "ItemPedido_produtorId_fkey" FOREIGN KEY ("produtorId") REFERENCES "Produtor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Entrega" ADD CONSTRAINT "Entrega_produtorId_fkey" FOREIGN KEY ("produtorId") REFERENCES "Produtor"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Entrega" ADD CONSTRAINT "Entrega_cicloId_fkey" FOREIGN KEY ("cicloId") REFERENCES "Ciclo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemEntrega" ADD CONSTRAINT "ItemEntrega_entregaId_fkey" FOREIGN KEY ("entregaId") REFERENCES "Entrega"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemEntrega" ADD CONSTRAINT "ItemEntrega_conteudoId_fkey" FOREIGN KEY ("conteudoId") REFERENCES "Conteudo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemEntrega" ADD CONSTRAINT "ItemEntrega_unidadeMedidaId_fkey" FOREIGN KEY ("unidadeMedidaId") REFERENCES "UnidadeMedida"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Recibo" ADD CONSTRAINT "Recibo_entregaId_fkey" FOREIGN KEY ("entregaId") REFERENCES "Entrega"("id") ON DELETE CASCADE ON UPDATE CASCADE;

