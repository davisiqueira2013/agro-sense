import { API_URL } from '../config';
import { apagarCopias, guardarCopia, lerCopia, marcarConectado, marcarSemConexao } from './offline';

const CHAVE_TOKEN = 'agrosense:token';
const TEMPO_LIMITE_MS = 10_000;

/** Evento disparado quando a API recusa o token (401); o AuthContext volta para o login. */
export const EVENTO_SESSAO_EXPIRADA = 'agrosense:sessao-expirada';

/** Erro devolvido pela API no formato { erro, codigo, detalhes? }. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly codigo: string,
    mensagem: string,
    public readonly detalhes?: unknown,
  ) {
    super(mensagem);
    this.name = 'ApiError';
  }
}

export const tokenStorage = {
  ler: () => {
    try {
      return localStorage.getItem(CHAVE_TOKEN);
    } catch {
      return null;
    }
  },
  salvar: (token: string) => {
    try {
      localStorage.setItem(CHAVE_TOKEN, token);
    } catch {
      /* navegação privada sem storage: o login vale só até recarregar */
    }
  },
  apagar: () => {
    try {
      localStorage.removeItem(CHAVE_TOKEN);
    } catch {
      /* ignora */
    }
  },
};

/**
 * Cliente HTTP único do frontend. Todas as telas falam com o backend por aqui:
 * - monta a URL a partir de VITE_API_URL;
 * - envia e recebe JSON;
 * - anexa o token JWT no cabeçalho Authorization;
 * - converte respostas de erro em ApiError com a mensagem da API;
 * - sem conexão, devolve a última resposta guardada da mesma consulta (services/offline.ts).
 */
export async function api<T>(caminho: string, opcoes: RequestInit = {}): Promise<T> {
  const token = tokenStorage.ler();
  const consulta = (opcoes.method ?? 'GET') === 'GET';

  let resposta: Response;
  try {
    resposta = await fetch(`${API_URL}${caminho}`, {
      ...opcoes,
      // Sinal fraco: desiste da consulta em 10 s e mostra os dados guardados.
      ...(consulta && { signal: AbortSignal.timeout(TEMPO_LIMITE_MS) }),
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...opcoes.headers,
      },
    });
  } catch {
    const copia = consulta ? lerCopia(caminho) : null;
    if (copia) return copia.corpo as T;
    marcarSemConexao();
    throw new ApiError(
      0,
      'SEM_CONEXAO',
      consulta ? 'Sem conexão com o servidor, e estes dados ainda não foram salvos neste aparelho.' : 'Sem conexão com o servidor. Esta ação precisa de internet.',
    );
  }
  marcarConectado();

  if (resposta.status === 204) return undefined as T;

  const corpo = await resposta.json().catch(() => ({}));

  if (!resposta.ok) {
    // Token recusado em uma rota protegida → encerra a sessão no frontend.
    if (resposta.status === 401 && token) {
      tokenStorage.apagar();
      apagarCopias();
      // Leva o motivo dado pela API (ex.: sessão expirada, usuário desativado).
      window.dispatchEvent(new CustomEvent(EVENTO_SESSAO_EXPIRADA, { detail: corpo.erro }));
    }
    // Erro de validação (400): mostra o primeiro campo inválido em vez do genérico "Dados inválidos".
    const primeiroDetalhe = Array.isArray(corpo.detalhes) ? corpo.detalhes[0]?.mensagem : undefined;
    const mensagem = primeiroDetalhe ?? corpo.erro ?? 'Falha na comunicação com o servidor';
    throw new ApiError(resposta.status, corpo.codigo ?? 'ERRO', mensagem, corpo.detalhes);
  }

  if (consulta) guardarCopia(caminho, corpo);
  return corpo as T;
}

/** Lê os erros de campo devolvidos pela API (400) para marcar no formulário. */
export function errosDeCampo(detalhes: unknown): { campo: string; mensagem: string }[] {
  return Array.isArray(detalhes) ? (detalhes as { campo: string; mensagem: string }[]) : [];
}
