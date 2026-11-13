DROP INDEX "AlocacaoCiclo_cicloId_conteudoId_key";

CREATE UNIQUE INDEX "AlocacaoCiclo_cicloId_conteudoId_produtorId_key" ON "AlocacaoCiclo"("cicloId", "conteudoId", "produtorId");
