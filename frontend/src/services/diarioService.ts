import type { CategoriaRegistro, RegistroDiario, RegistroEntrada } from '../app/types';
import { api, ApiError } from './api';
import { enfileirar } from './offline';

export type FiltrosDiario = { busca?: string; categoria?: CategoriaRegistro; talhaoId?: number };

export const diarioService = {
  /** GET /api/diario?busca=&categoria=&talhaoId= */
  listar: (filtros: FiltrosDiario = {}) => {
    const params = new URLSearchParams();
    for (const [chave, valor] of Object.entries(filtros)) if (valor) params.set(chave, String(valor));
    const query = params.toString();
    return api<RegistroDiario[]>(`/diario${query ? `?${query}` : ''}`);
  },

  /** POST /api/diario — o autor é definido pela API (RN10). */
  criarNaApi: (dados: RegistroEntrada & { chaveCliente?: string }) =>
    api<RegistroDiario>('/diario', { method: 'POST', body: JSON.stringify(dados) }),

  /** Cria o registro na API ou, sem conexão, guarda no aparelho para enviar depois (devolve null). */
  criar: async (dados: RegistroEntrada, usuario: { id: number; nome: string }) => {
    try {
      return await diarioService.criarNaApi(dados);
    } catch (falha) {
      if (falha instanceof ApiError && falha.codigo === 'SEM_CONEXAO' && enfileirar(dados, usuario)) return null;
      throw falha;
    }
  },

  /** PUT /api/diario/:id */
  atualizar: (id: number, dados: Partial<RegistroEntrada>) =>
    api<RegistroDiario>(`/diario/${id}`, { method: 'PUT', body: JSON.stringify(dados) }),

  /** DELETE /api/diario/:id */
  excluir: (id: number) => api<void>(`/diario/${id}`, { method: 'DELETE' }),
};
