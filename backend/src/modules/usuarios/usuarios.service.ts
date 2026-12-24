import { randomInt } from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { Prisma } from '../../generated/prisma/client.js';
import { AppError } from '../../lib/AppError.js';
import { prisma } from '../../lib/prisma.js';
import { travar } from '../../lib/trava.js';
import type { AtualizarUsuario, CriarUsuario } from './usuarios.schema.js';

/** Campos que podem sair da API (nunca o hash da senha). */
const publicos = { id: true, nome: true, email: true, cargo: true, perfil: true, ativo: true, trocarSenha: true, criadoEm: true } as const;

export async function listar() {
  return prisma.usuario.findMany({ select: publicos, orderBy: [{ ativo: 'desc' }, { nome: 'asc' }] });
}

/** Usuários ativos, para os campos "Responsável" das telas. */
export async function responsaveis() {
  return prisma.usuario.findMany({ where: { ativo: true }, select: { id: true, nome: true, cargo: true }, orderBy: { nome: 'asc' } });
}

async function buscar(id: number) {
  const usuario = await prisma.usuario.findUnique({ where: { id } });
  if (!usuario) throw new AppError(404, 'USUARIO_NAO_ENCONTRADO', 'Usuário não encontrado');
  return usuario;
}

/** RN11 — e-mail único (sem diferenciar maiúsculas). */
async function garantirEmailDisponivel(email: string, ignorarId?: number) {
  const existente = await prisma.usuario.findFirst({
    where: { email: { equals: email, mode: 'insensitive' }, NOT: ignorarId ? { id: ignorarId } : undefined },
    select: { id: true },
  });
  if (existente) throw new AppError(409, 'EMAIL_DUPLICADO', `O e-mail ${email} já está cadastrado`);
}

/**
 * RN11 — o sistema nunca pode ficar sem ao menos um administrador ativo.
 * A trava faz a contagem e a gravação valerem como um passo só: dois administradores
 * que se desativam ao mesmo tempo são atendidos um depois do outro.
 */
async function garantirOutroAdminAtivo(tx: Prisma.TransactionClient, id: number) {
  await travar(tx, 'ADMINISTRADORES');
  const outros = await tx.usuario.count({ where: { perfil: 'ADMIN', ativo: true, NOT: { id } } });
  if (outros === 0) {
    throw new AppError(422, 'ULTIMO_ADMIN', 'Este é o único administrador ativo. Cadastre ou ative outro administrador antes.');
  }
}

export async function criar({ senha, ...dados }: CriarUsuario) {
  await garantirEmailDisponivel(dados.email);
  return prisma.usuario.create({
    data: { ...dados, senhaHash: await bcrypt.hash(senha, 10) },
    select: publicos,
  });
}

export async function atualizar(id: number, { senha, ...dados }: AtualizarUsuario, adminId: number) {
  const atual = await buscar(id);
  if (dados.email) await garantirEmailDisponivel(dados.email, id);

  const deixaDeSerAdmin = atual.perfil === 'ADMIN' && dados.perfil && dados.perfil !== 'ADMIN';
  if (deixaDeSerAdmin) {
    // RN11 — o administrador não pode tirar o próprio perfil (perderia o acesso a esta tela).
    if (id === adminId) throw new AppError(422, 'AUTO_REBAIXAMENTO', 'Você não pode remover o seu próprio perfil de administrador');
  }
  // Senha definida pelo administrador para outra pessoa vale como temporária.
  const novaSenha = senha && { senhaHash: await bcrypt.hash(senha, 10), trocarSenha: id !== adminId };

  return prisma.$transaction(async (tx) => {
    if (deixaDeSerAdmin && atual.ativo) await garantirOutroAdminAtivo(tx, id);
    return tx.usuario.update({ where: { id }, data: { ...dados, ...novaSenha }, select: publicos });
  });
}

/**
 * RN11 — ativar/desativar.
 * O administrador não pode desativar a própria conta, nem o último administrador ativo.
 * Um usuário desativado perde o acesso na próxima requisição (o middleware autenticar confere o banco).
 */
export async function alterarStatus(id: number, ativo: boolean, adminId: number) {
  const atual = await buscar(id);
  if (!ativo && id === adminId) throw new AppError(422, 'AUTO_DESATIVACAO', 'Você não pode desativar a sua própria conta');

  return prisma.$transaction(async (tx) => {
    if (!ativo && atual.perfil === 'ADMIN') await garantirOutroAdminAtivo(tx, id);
    return tx.usuario.update({ where: { id }, data: { ativo }, select: publicos });
  });
}

/** Sem letras e números parecidos (0/O, 1/l/I), para ditar a senha sem erro. */
const ALFABETO_SENHA = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';

function gerarSenhaTemporaria(tamanho = 10) {
  return Array.from({ length: tamanho }, () => ALFABETO_SENHA[randomInt(ALFABETO_SENHA.length)]).join('');
}

/**
 * Esqueci minha senha: o administrador gera uma senha temporária para outro usuário.
 * A senha volta uma única vez na resposta (o banco guarda só o hash) e o usuário
 * precisa criar uma nova no próximo acesso.
 */
export async function redefinirSenha(id: number, adminId: number) {
  if (id === adminId) {
    throw new AppError(422, 'AUTO_REDEFINICAO', 'Para trocar a sua própria senha, use "Alterar senha" no seu perfil');
  }
  const atual = await buscar(id);
  if (!atual.ativo) throw new AppError(422, 'USUARIO_INATIVO', 'Ative o usuário antes de redefinir a senha');

  const senhaTemporaria = gerarSenhaTemporaria();
  await prisma.usuario.update({ where: { id }, data: { senhaHash: await bcrypt.hash(senhaTemporaria, 10), trocarSenha: true } });
  return { senhaTemporaria };
}
