import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Toaster } from 'sonner';
import { AuthProvider } from '../../contexts/AuthContext';
import { comSessao, rotasBasicas, simularApi, usuarios } from '../../test/apiFalsa';
import App from '../App';
import type { AlertaClimatico, Atividade, Relatorio, Talhao, Usuario, UsuarioLogado } from '../types';

const talhao: Talhao = {
  id: 1, nome: 'Talhão A1', municipio: 'Londrina', uf: 'PR', cultura: 'Soja', areaHa: 45.2, status: 'ATIVO', latitude: -23.3, longitude: -51.1,
  temperaturaAtual: 24, umidadeAtual: 68, climaAtualizadoEm: '2026-12-24T10:00:00.000Z', _count: { atividades: 2 },
};
const atividade: Atividade = {
  id: 7, tipo: 'PULVERIZACAO', status: 'AGENDADA', situacao: 'ATRASADA', dataPrevista: '2026-12-01T15:00:00.000Z', dataConclusao: null, observacao: null,
  talhao: { id: 1, nome: 'Talhão A1' }, responsavel: { id: 2, nome: 'Ana Ferreira' },
};
const alerta: AlertaClimatico = {
  id: 3, tipo: 'VENTO_FORTE', severidade: 'AVISO', titulo: 'Vento Forte', descricao: 'Rajadas acima de 40 km/h.', inicio: '2026-12-24T03:00:00.000Z', fim: null,
  origem: 'PREVISAO', situacao: 'ATIVO', todaFazenda: false, talhoes: [{ id: 1, nome: 'Talhão A1' }],
};
const relatorio: Relatorio = {
  id: 5, tipo: 'CUSTOS', titulo: 'Relatório de Custos', periodoInicio: '2026-12-01T15:00:00.000Z', periodoFim: '2026-12-24T15:00:00.000Z',
  arquivo: 'relatorio.pdf', tamanhoBytes: 4096, geradoEm: '2026-12-24T15:00:00.000Z', geradoPor: { id: 2, nome: 'Ana Ferreira' },
};
const ana: Usuario = { ...usuarios.tecnico, criadoEm: '2026-08-15T12:00:00.000Z' };

/** Abre o sistema já logado e entra na tela pelo menu. */
async function abrirTela(tela: string, rotas: Record<string, unknown>, quem: UsuarioLogado = usuarios.admin) {
  comSessao();
  const { chamadas } = simularApi({ ...rotasBasicas(quem), 'GET /talhoes': [talhao], 'GET /usuarios/responsaveis': [], ...rotas });
  render(<AuthProvider><App /><Toaster /></AuthProvider>);
  const usuario = userEvent.setup();
  await usuario.click(await screen.findByRole('button', { name: tela }));
  return { chamadas, usuario };
}

describe('Demais telas', () => {
  it('CTI-36 Talhões: mostra os dados da API e a recusa de excluir talhão com atividades (RN03)', async () => {
    const recusa = { status: 409, corpo: { erro: 'Talhão A1 tem 2 atividades e não pode ser excluído', codigo: 'TALHAO_COM_ATIVIDADES' } };
    const { usuario } = await abrirTela('Talhões', { 'DELETE /talhoes/1': recusa });
    expect(await screen.findByRole('heading', { name: 'Talhão A1' })).toBeInTheDocument();
    await usuario.click(screen.getByRole('button', { name: 'Excluir Talhão A1' }));
    await usuario.click(await screen.findByRole('button', { name: 'Excluir' }));
    expect(await screen.findByText('Talhão A1 tem 2 atividades e não pode ser excluído')).toBeInTheDocument();
  });

  it('CTI-37 Atividades: destaca a atrasada e mostra o bloqueio por vento ao iniciar (RN04, RN05)', async () => {
    const bloqueio = { status: 409, corpo: { erro: 'Pulverização bloqueada: há alerta de vento forte', codigo: 'PULVERIZACAO_BLOQUEADA_VENTO' } };
    const { usuario, chamadas } = await abrirTela('Atividades', { 'GET /atividades': [atividade], 'PATCH /atividades/7/status': bloqueio });
    expect((await screen.findAllByText('Atrasada')).length).toBeGreaterThan(1); // filtro e linha da lista
    await usuario.click(screen.getByRole('button', { name: /Iniciar/ }));
    expect(await screen.findByText('Pulverização bloqueada: há alerta de vento forte')).toBeInTheDocument();
    expect(chamadas.find((c) => c.metodo === 'PATCH')?.corpo).toEqual({ status: 'EM_ANDAMENTO' });
  });

  it('CTI-38 Alertas: mostra a origem do alerta e o aviso quando a previsão está indisponível (RN09)', async () => {
    const fora = { status: 502, corpo: { erro: 'Não foi possível consultar a previsão do tempo', codigo: 'CLIMA_INDISPONIVEL' } };
    const { usuario } = await abrirTela('Alertas Climáticos', { 'GET /alertas': [], 'POST /alertas/sincronizar': fora });
    await usuario.click(await screen.findByRole('button', { name: 'Atualizar previsão' }));
    expect(await screen.findByText('Não foi possível consultar a previsão do tempo')).toBeInTheDocument();
  });

  it('CTI-39 Alertas: encerrar chama a API e confirma na tela', async () => {
    const { usuario, chamadas } = await abrirTela('Diário de Campo', {
      'GET /diario': [], 'GET /alertas': [alerta], 'PATCH /alertas/3/encerrar': { ...alerta, situacao: 'ENCERRADO' },
    });
    await usuario.click(screen.getByRole('button', { name: /^Notificações/ }));
    await usuario.click(await screen.findByRole('button', { name: 'Encerrar' }));
    expect(await screen.findByText('Alerta "Vento Forte" encerrado')).toBeInTheDocument();
    expect(chamadas.some((c) => c.metodo === 'PATCH' && c.caminho === '/alertas/3/encerrar')).toBe(true);
  });

  it('CTI-40 Relatórios: LEITOR vê e baixa, mas não gera nem exclui (RN12)', async () => {
    await abrirTela('Relatórios PDF', { 'GET /relatorios': [relatorio] }, usuarios.leitor);
    expect(await screen.findByRole('button', { name: /^Baixar/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Gerar Relatório' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Excluir/ })).not.toBeInTheDocument();
  });

  it('CTI-41 Usuários: redefinir a senha mostra a senha temporária uma única vez (RN11)', async () => {
    const { usuario, chamadas } = await abrirTela('Usuários', {
      'GET /usuarios': [ana], 'POST /usuarios/2/redefinir-senha': { senhaTemporaria: 'Kp7mQx3vRa' },
    });
    await usuario.click(await screen.findByRole('button', { name: 'Redefinir senha de Ana Ferreira' }));
    await usuario.click(await screen.findByRole('button', { name: 'Gerar senha temporária' }));
    expect(await screen.findByTestId('senha-temporaria')).toHaveTextContent('Kp7mQx3vRa');
    await usuario.click(screen.getByRole('button', { name: 'Pronto' }));
    await waitFor(() => expect(screen.queryByText('Kp7mQx3vRa')).not.toBeInTheDocument());
    expect(chamadas.filter((c) => c.caminho === '/usuarios/2/redefinir-senha')).toHaveLength(1);
  });
});
