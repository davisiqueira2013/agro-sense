import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from '../../contexts/AuthContext';
import { comSessao, insumos, resumoEstoque, simularApi, usuarios } from '../../test/apiFalsa';
import type { UsuarioLogado } from '../types';
import { EstoquePage } from './EstoquePage';

/** Abre a tela de Estoque já logado com o perfil informado. */
function abrirEstoque(usuario: UsuarioLogado, rotasExtras: Record<string, unknown> = {}) {
  comSessao();
  const api = simularApi({
    'GET /auth/me': usuario,
    'GET /insumos': insumos,
    'GET /insumos/resumo': resumoEstoque,
    ...rotasExtras,
  });
  function Tela() {
    const { usuario: logado } = useAuth();
    return logado ? <EstoquePage /> : null;
  }
  render(<AuthProvider><Tela /></AuthProvider>);
  return api;
}

const linhaDo = async (nome: string) => (await screen.findByText(nome)).closest('tr')!;

describe('Tela de Estoque (RN06 e RN07)', () => {
  it('CTI-12 lista os insumos da API com status, quantidade e os cards de resumo', async () => {
    abrirEstoque(usuarios.tecnico);
    const npk = await linhaDo('Fertilizante NPK');
    expect(within(npk).getByText('Baixo')).toBeInTheDocument();
    expect(within(npk).getByText('120 kg')).toBeInTheDocument();
    expect(within(npk).getByText('mín. 200 kg')).toBeInTheDocument();
    expect(screen.getByText('ABAIXO DO MÍNIMO').parentElement).toHaveTextContent('1');
  });

  it('CTI-13 LEITOR só consulta: sem Adicionar, Entrada, Saída ou Editar', async () => {
    abrirEstoque(usuarios.leitor);
    const npk = await linhaDo('Fertilizante NPK');
    expect(within(npk).queryByRole('button', { name: /entrada|saída/i })).not.toBeInTheDocument();
    expect(within(npk).queryByLabelText('Editar Fertilizante NPK')).not.toBeInTheDocument();
    expect(within(npk).getByLabelText('Histórico de Fertilizante NPK')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /adicionar insumo/i })).not.toBeInTheDocument();
  });

  it('CTI-14 registra uma saída: mostra o saldo previsto, envia à API e confirma com aviso', async () => {
    const { chamadas } = abrirEstoque(usuarios.tecnico, {
      'POST /insumos/2/movimentacoes': { ...insumos[1], quantidade: 50, valorEmEstoque: 15500 },
    });
    const aviso = vi.spyOn(toast, 'success');
    const usuario = userEvent.setup();
    await usuario.click(within(await linhaDo('Semente de Soja')).getByRole('button', { name: /saída/i }));

    const dialogo = await screen.findByRole('dialog', { name: /saída de estoque/i });
    await usuario.type(within(dialogo).getByLabelText(/quantidade/i), '30');
    expect(within(dialogo).getByText(/saldo após a operação: 50 sc/i)).toBeInTheDocument();
    await usuario.click(within(dialogo).getByRole('button', { name: 'Registrar saída' }));

    await vi.waitFor(() => expect(aviso).toHaveBeenCalledWith('Saída de 30 sc registrada', expect.objectContaining({ description: expect.stringContaining('novo saldo 50 sc') })));
    expect(chamadas.find((c) => c.metodo === 'POST')?.corpo).toEqual({ tipo: 'SAIDA', quantidade: 30 });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('CTI-15 RN06 — saldo insuficiente: o erro da API aparece no diálogo, que continua aberto', async () => {
    abrirEstoque(usuarios.tecnico, {
      'POST /insumos/1/movimentacoes': { status: 422, corpo: { erro: 'Saldo insuficiente para Fertilizante NPK', codigo: 'SALDO_INSUFICIENTE' } },
    });
    const usuario = userEvent.setup();
    await usuario.click(within(await linhaDo('Fertilizante NPK')).getByRole('button', { name: /saída/i }));
    const dialogo = await screen.findByRole('dialog');
    await usuario.type(within(dialogo).getByLabelText(/quantidade/i), '500');
    expect(within(dialogo).getByText(/saldo após a operação: -380 kg/i)).toBeInTheDocument();
    await usuario.click(within(dialogo).getByRole('button', { name: 'Registrar saída' }));

    expect(await within(dialogo).findByText('Saldo insuficiente para Fertilizante NPK')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('CTI-16 quantidade zero é recusada no próprio formulário, sem chamar a API', async () => {
    const { chamadas } = abrirEstoque(usuarios.tecnico);
    const usuario = userEvent.setup();
    await usuario.click(within(await linhaDo('Fertilizante NPK')).getByRole('button', { name: /entrada/i }));
    const dialogo = await screen.findByRole('dialog', { name: /entrada de estoque/i });
    await usuario.type(within(dialogo).getByLabelText(/quantidade/i), '0');
    await usuario.click(within(dialogo).getByRole('button', { name: 'Registrar entrada' }));

    expect(await within(dialogo).findByText('A quantidade deve ser maior que zero')).toBeInTheDocument();
    expect(chamadas.some((c) => c.metodo === 'POST')).toBe(false);
  });

  it('CTI-17 filtros viram parâmetros da consulta à API', async () => {
    const { chamadas } = abrirEstoque(usuarios.tecnico);
    const usuario = userEvent.setup();
    await linhaDo('Fertilizante NPK');
    await usuario.selectOptions(screen.getByLabelText('Filtrar por status'), 'BAIXO');
    await usuario.type(screen.getByLabelText('Buscar insumos'), 'npk');

    // A busca espera 300 ms depois da digitação antes de consultar.
    const ultimaConsulta = () => chamadas.filter((c) => c.caminho === '/insumos').length;
    await vi.waitFor(() => {
      const urls = vi.mocked(fetch).mock.calls.map(([url]) => String(url));
      expect(urls.some((url) => url.includes('status=BAIXO') && url.includes('busca=npk'))).toBe(true);
    }, { timeout: 2000 });
    expect(ultimaConsulta()).toBeGreaterThan(1);
    expect(screen.getByRole('button', { name: /limpar/i })).toBeInTheDocument();
  });
});
