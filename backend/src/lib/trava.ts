import type { Prisma } from '../generated/prisma/client.js';

/**
 * Operações que precisam acontecer uma de cada vez, mesmo com pedidos simultâneos.
 * Cada número identifica uma trava consultiva (advisory lock) do PostgreSQL.
 */
const TRAVAS = {
  /** RN11 — contar os administradores ativos e só então desativar ou rebaixar um deles. */
  ADMINISTRADORES: 1101,
  /** RN09 — procurar o alerta automático existente e só então criar, atualizar ou encerrar. */
  ALERTAS_DA_PREVISAO: 901,
} as const;

/**
 * Espera a vez e segura a trava até o fim da transação (commit ou rollback a liberam).
 * Funciona também com mais de uma instância da API, porque a trava fica no banco.
 */
export async function travar(tx: Prisma.TransactionClient, trava: keyof typeof TRAVAS) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(${TRAVAS[trava]}::bigint)`;
}
