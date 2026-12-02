import { vi } from 'vitest';
import type { CustoMensal, Insumo, ResumoDashboard, UsuarioLogado } from '../app/types';

/** Resposta simulada: status HTTP e corpo JSON. */
type Resposta = { status?: number; corpo?: unknown };
type Manipulador = (requisicao: { corpo: unknown; url: URL }) => Resposta | unknown;

export type Chamada = { metodo: string; caminho: string; corpo: unknown; cabecalhos: Record<string, string> };

/**
 * Substitui o fetch por uma API falsa.
 * As rotas são "MÉTODO /caminho" sem o prefixo /api e sem a query string (ex.: "GET /insumos").
 * O manipulador devolve { status, corpo } ou, por atalho, só o corpo (status 200).
 * Rotas não declaradas respondem 404, o que torna visível qualquer chamada inesperada.
 */
export function simularApi(rotas: Record<string, Manipulador | unknown>) {
  const chamadas: Chamada[] = [];

  const fetchFalso = vi.fn(async (entrada: RequestInfo | URL, opcoes: RequestInit = {}) => {
    const url = new URL(String(entrada), 'http://localhost');
    const caminho = url.pathname.replace(/^\/api/, '');
    const metodo = (opcoes.method ?? 'GET').toUpperCase();
    const corpo = typeof opcoes.body === 'string' ? JSON.parse(opcoes.body) : undefined;
    chamadas.push({ metodo, caminho, corpo, cabecalhos: (opcoes.headers ?? {}) as Record<string, string> });

    const rota = rotas[`${metodo} ${caminho}`];
    let resposta: Resposta = { status: 404, corpo: { erro: `Rota não simulada: ${metodo} ${caminho}`, codigo: 'ROTA_NAO_ENCONTRADA' } };
    if (rota !== undefined) {
      const resultado = typeof rota === 'function' ? (rota as Manipulador)({ corpo, url }) : rota;
      // { status: número, corpo } é uma resposta completa; qualquer outro valor é o corpo (status 200).
      // (Um insumo também tem "status", mas em texto, por isso a checagem do tipo.)
      const completa = resultado && typeof resultado === 'object' && typeof (resultado as Resposta).status === 'number';
      resposta = completa ? (resultado as Resposta) : { corpo: resultado };
    }
    const status = resposta.status ?? 200;
    return new Response(status === 204 ? null : JSON.stringify(resposta.corpo ?? {}), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  });

  vi.stubGlobal('fetch', fetchFalso);
  return { chamadas, fetch: fetchFalso };
}

// ---------- Dados de exemplo (mesmos nomes do seed) ----------

export const usuarios: Record<'admin' | 'tecnico' | 'leitor', UsuarioLogado> = {
  admin: { id: 1, nome: 'Rodrigo Figueiredo', email: 'rodrigo@agrosense.com.br', cargo: 'Administrador', perfil: 'ADMIN', ativo: true },
  tecnico: { id: 2, nome: 'Ana Ferreira', email: 'ana.agronoma@agrosense.com.br', cargo: 'Engenheira Agrônoma', perfil: 'TECNICO', ativo: true },
  leitor: { id: 5, nome: 'Leitor de Teste', email: 'leitor@agrosense.com.br', cargo: 'Consultor', perfil: 'LEITOR', ativo: true },
};

export const insumos: Insumo[] = [
  { id: 1, nome: 'Fertilizante NPK', categoria: 'FERTILIZANTES', unidade: 'kg', quantidade: 120, estoqueMinimo: 200, custoUnitario: 4.5, valorEmEstoque: 540, status: 'BAIXO' },
  { id: 2, nome: 'Semente de Soja', categoria: 'SEMENTES', unidade: 'sc', quantidade: 80, estoqueMinimo: 20, custoUnitario: 310, valorEmEstoque: 24800, status: 'NORMAL' },
];

export const resumoEstoque = { totalItens: 2, abaixoMinimo: 1, emAtencao: 0, valorEstimado: 25340 };

export const resumoDashboard: ResumoDashboard = {
  data: new Date().toISOString(),
  talhoes: { total: 6, ativos: 3 },
  alertas: { ativos: 2, porSeveridade: { CRITICO: 1, ATENCAO: 1, AVISO: 0 } },
  gastoMes: { valor: 19657.5, referencia: 'dezembro/2026' },
  insumos: { criticos: 1, emAtencao: 0 },
  atividades: { atrasadas: 1, hoje: 2 },
  alertasRapidos: [],
};

export const custos: CustoMensal[] = [
  { mes: '2026-12', rotulo: 'dez', total: 1000, SEMENTES: 400, FERTILIZANTES: 300, DEFENSIVOS: 200, COMBUSTIVEL: 100 },
];

/** Rotas que qualquer tela logada usa (sessão, contador de alertas e Dashboard). */
export const rotasBasicas = (usuario: UsuarioLogado) => ({
  'GET /auth/me': usuario,
  'GET /alertas': [],
  'GET /dashboard/resumo': resumoDashboard,
  'GET /dashboard/custos': custos,
});

/** Simula um usuário já logado (token salvo no navegador). */
export const comSessao = () => localStorage.setItem('agrosense:token', 'token-de-teste');
