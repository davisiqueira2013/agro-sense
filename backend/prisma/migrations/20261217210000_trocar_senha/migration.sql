-- Redefinição de senha: marca o usuário que entrou com uma senha temporária
-- e precisa criar uma nova no próximo acesso.

-- AlterTable
ALTER TABLE "Usuario" ADD COLUMN     "trocarSenha" BOOLEAN NOT NULL DEFAULT false;
