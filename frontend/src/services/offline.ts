import type { RegistroDiario, RegistroEntrada } from '../app/types';

/**
 * Uso sem internet. Duas partes, ambas guardadas no aparelho:
 * 1. cópia da última resposta de cada consulta, mostrada quando não há conexão;
 * 2. fila dos registros do diário feitos sem conexão, enviados quando ela volta.
 */
const PREFIXO_COPIA = 'agrosense:copia:';
const CHAVE_FILA = 'agrosense:fila-diario';

/** Consultas que podem ser vistas sem internet. A lista de usuários fica de fora por ter dados pessoais. */
const CONSULTAS = [/^\/auth\/me$/, /^\/talhoes/, /^\/atividades/, /^\/insumos/, /^\/dashboard/, /^\/alertas/, /^\/diario/, /^\/usuarios\/responsaveis$/];
export const podeGuardar = (caminho: string) => CONSULTAS.some((c) => c.test(caminho));

function ler<T>(chave: string): T | null {
  try {
    const texto = localStorage.getItem(chave);
    return texto ? (JSON.parse(texto) as T) : null;
  } catch {
    return null;
  }
}

function gravar(chave: string, valor: unknown) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
    return true;
  } catch {
    return false; // sem espaço ou navegação privada
  }
}

// ---------- Situação da conexão (lida pelo aviso no topo da tela) ----------

export type SituacaoOffline = { semConexao: boolean; copiaDe: string | null; pendentes: number };

let situacao: SituacaoOffline = { semConexao: false, copiaDe: null, pendentes: 0 };
const ouvintes = new Set<() => void>();

function atualizar(mudanca: Partial<SituacaoOffline>) {
  const nova = { ...situacao, ...mudanca };
  if (nova.semConexao === situacao.semConexao && nova.copiaDe === situacao.copiaDe && nova.pendentes === situacao.pendentes) return;
  situacao = nova;
  ouvintes.forEach((avisar) => avisar());
}

export const lerSituacao = () => situacao;
export function ouvirSituacao(avisar: () => void) {
  ouvintes.add(avisar);
  return () => void ouvintes.delete(avisar);
}

// ---------- Cópia das consultas ----------

type Copia = { em: string; corpo: unknown };

export function guardarCopia(caminho: string, corpo: unknown) {
  if (podeGuardar(caminho)) gravar(PREFIXO_COPIA + caminho, { em: new Date().toISOString(), corpo } satisfies Copia);
}

/** Devolve a cópia guardada e registra que a tela está mostrando dados salvos. */
export function lerCopia(caminho: string): Copia | null {
  const copia = ler<Copia>(PREFIXO_COPIA + caminho);
  if (copia) atualizar({ semConexao: true, copiaDe: copia.em });
  return copia;
}

export const marcarSemConexao = () => atualizar({ semConexao: true });
export const marcarConectado = () => atualizar({ semConexao: false, copiaDe: null });

/** Ao sair: apaga as cópias. A fila fica, porque ainda não chegou ao servidor. */
export function apagarCopias() {
  try {
    for (const chave of Object.keys(localStorage)) if (chave.startsWith(PREFIXO_COPIA)) localStorage.removeItem(chave);
  } catch {
    /* ignora */
  }
}

// ---------- Fila do diário ----------

export type ItemFila = { chaveCliente: string; usuarioId: number; autor: string; criadoEm: string; dados: RegistroEntrada; erro?: string };

/** Usuário logado: o aviso conta apenas os registros dele. */
let usuarioAtual = 0;

const lerFila = () => ler<ItemFila[]>(CHAVE_FILA) ?? [];
function gravarFila(fila: ItemFila[]) {
  const gravou = gravar(CHAVE_FILA, fila);
  atualizar({ pendentes: pendentesDe(usuarioAtual).length });
  return gravou;
}

/** Itens do usuário logado: um aparelho compartilhado não envia registros em nome de outra pessoa (RN10). */
export const pendentesDe = (usuarioId: number) => lerFila().filter((i) => i.usuarioId === usuarioId);
export function contarPendentes(usuarioId: number) {
  usuarioAtual = usuarioId;
  atualizar({ pendentes: pendentesDe(usuarioId).length });
}

/** Guarda o registro no aparelho. Devolve false se o navegador não permitir gravar. */
export function enfileirar(dados: RegistroEntrada, usuario: { id: number; nome: string }) {
  // A chave identifica o registro: se o envio se repetir, a API não duplica.
  const item: ItemFila = { chaveCliente: crypto.randomUUID(), usuarioId: usuario.id, autor: usuario.nome, criadoEm: new Date().toISOString(), dados };
  return gravarFila([...lerFila(), item]) ? item : null;
}

export const descartar = (chaveCliente: string) => gravarFila(lerFila().filter((i) => i.chaveCliente !== chaveCliente));

type Enviar = (dados: RegistroEntrada & { chaveCliente: string }) => Promise<RegistroDiario>;
let enviando = false;

/**
 * Envia a fila do usuário, na ordem em que foi escrita. Para na primeira falha de conexão.
 * Um registro recusado pela API (ex.: talhão excluído) continua na fila com o motivo, para a pessoa decidir.
 */
export async function enviarFila(usuarioId: number, enviar: Enviar) {
  if (enviando) return { enviados: 0, recusados: 0 };
  enviando = true;
  let enviados = 0;
  let recusados = 0;
  try {
    // Os já recusados não são reenviados sozinhos: a pessoa lê o motivo e descarta.
    for (const item of pendentesDe(usuarioId).filter((i) => !i.erro)) {
      try {
        await enviar({ ...item.dados, chaveCliente: item.chaveCliente });
        descartar(item.chaveCliente);
        enviados += 1;
      } catch (falha) {
        const { status = 0, message = 'Erro inesperado' } = falha as { status?: number; message?: string };
        if (status < 400 || status === 401 || status >= 500) break; // sem conexão, sessão vencida ou servidor fora: tenta depois
        gravarFila(lerFila().map((i) => (i.chaveCliente === item.chaveCliente ? { ...i, erro: message } : i)));
        recusados += 1;
      }
    }
  } finally {
    enviando = false;
    contarPendentes(usuarioId);
  }
  return { enviados, recusados };
}
