-- Registros criados sem internet: o aplicativo gera uma chave única para cada registro.
-- Se o mesmo envio chegar duas vezes, a API reconhece a chave e não duplica o registro.

-- AlterTable
ALTER TABLE "RegistroDiario" ADD COLUMN     "chaveCliente" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "RegistroDiario_chaveCliente_key" ON "RegistroDiario"("chaveCliente");
