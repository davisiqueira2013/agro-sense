import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from '../app/App';
import { AuthProvider } from '../contexts/AuthContext';
import { comSessao, rotasBasicas, simularApi, usuarios } from '../test/apiFalsa';
import { api, ApiError } from './api';
import { contarPendentes, enfileirar, enviarFila, marcarConectado, pendentesDe } from './offline';

const registro = { titulo: 'Foco de ferrugem', texto: 'Folhas baixas do talhão.', categoria: 'DOENCAS' as const };
const semInternet = () => vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
const [ana, rodrigo] = [usuarios.tecnico, usuarios.admin];

beforeEach(() => {
  contarPendentes(0);
  marcarConectado();
});

describe('Uso sem internet', () => {
  it('CTI-30 sem conexão, a consulta devolve a última resposta guardada', async () => {
    simularApi({ 'GET /talhoes': [{ id: 1, nome: 'Talhão A1' }] });
    await api('/talhoes');
    semInternet();
    expect(await api('/talhoes')).toEqual([{ id: 1, nome: 'Talhão A1' }]);
  });

  it('CTI-31 depois do login, recarregar a página sem conexão mantém a sessão', async () => {
    simularApi({ ...rotasBasicas(ana), 'POST /auth/login': { token: 'token-novo', usuario: ana } });
    const { unmount } = render(<AuthProvider><App /></AuthProvider>);
    const usuario = userEvent.setup();
    await usuario.type(screen.getByLabelText('E-mail'), ana.email);
    await usuario.type(screen.getByLabelText('Senha'), 'agrosense123');
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }));
    await screen.findByRole('heading', { name: 'Dashboard', level: 1 });

    unmount();
    semInternet();
    render(<AuthProvider><App /></AuthProvider>);
    expect(await screen.findByRole('heading', { name: 'Dashboard', level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Mostrando os dados salvos em');
  });

  it('CTI-32 a lista de usuários, que tem dados pessoais, nunca é guardada no aparelho', async () => {
    simularApi({ 'GET /usuarios': [{ id: 1, email: 'rodrigo@agrosense.com.br' }] });
    await api('/usuarios');
    expect(Object.values(localStorage).join()).not.toContain('rodrigo@');
    semInternet();
    await expect(api('/usuarios')).rejects.toMatchObject({ codigo: 'SEM_CONEXAO' });
  });

  it('CTI-33 registro do diário feito sem conexão fica na tela e é enviado quando a internet volta', async () => {
    comSessao();
    const rotas = { ...rotasBasicas(ana), 'GET /talhoes': [], 'GET /diario': [] };
    simularApi(rotas);
    render(<AuthProvider><App /></AuthProvider>);
    const usuario = userEvent.setup();
    await usuario.click(await screen.findByRole('button', { name: 'Diário de Campo' }));
    await screen.findByText('Nenhum registro no diário ainda.');

    semInternet();
    await usuario.click(screen.getByRole('button', { name: 'Novo Registro' }));
    await usuario.type(screen.getByLabelText('Título *'), registro.titulo);
    await usuario.type(screen.getByLabelText('Observação *'), registro.texto);
    await usuario.click(screen.getByRole('button', { name: 'Salvar registro' }));
    expect(await screen.findByRole('region', { name: 'Aguardando envio' })).toHaveTextContent(registro.titulo);
    expect(screen.getByRole('status')).toHaveTextContent('1 registro(s) do diário aguardando envio');

    const { chamadas } = simularApi({ ...rotas, 'POST /diario': { status: 201, corpo: { id: 9 } } });
    act(() => void window.dispatchEvent(new Event('online')));
    await waitFor(() => expect(pendentesDe(ana.id)).toHaveLength(0));
    expect(chamadas.find((c) => c.metodo === 'POST')?.corpo).toMatchObject({ titulo: registro.titulo, chaveCliente: expect.any(String) });
  });

  it('CTI-34 em aparelho compartilhado, só os registros de quem está logado são enviados (RN10)', async () => {
    enfileirar(registro, ana);
    enfileirar(registro, rodrigo);
    const enviar = vi.fn().mockResolvedValue({});
    expect(await enviarFila(ana.id, enviar)).toEqual({ enviados: 1, recusados: 0 });
    expect(pendentesDe(rodrigo.id)).toHaveLength(1);
  });

  it('CTI-35 queda no meio do envio mantém o que falta; recusa do servidor guarda o motivo', async () => {
    enfileirar(registro, ana);
    enfileirar({ ...registro, titulo: 'Segundo' }, ana);
    const cai = vi.fn().mockResolvedValueOnce({}).mockRejectedValueOnce(new ApiError(0, 'SEM_CONEXAO', 'Sem conexão'));
    expect(await enviarFila(ana.id, cai)).toEqual({ enviados: 1, recusados: 0 });
    expect(pendentesDe(ana.id)).toHaveLength(1);

    const recusa = vi.fn().mockRejectedValue(new ApiError(422, 'TALHAO_NAO_ENCONTRADO', 'O talhão selecionado não existe'));
    expect(await enviarFila(ana.id, recusa)).toEqual({ enviados: 0, recusados: 1 });
    expect(pendentesDe(ana.id)[0]).toMatchObject({ dados: { titulo: 'Segundo' }, erro: 'O talhão selecionado não existe' });
  });
});
