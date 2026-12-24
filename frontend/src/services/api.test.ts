import { describe, expect, it, vi } from 'vitest';
import { simularApi } from '../test/apiFalsa';
import { api, ApiError, EVENTO_SESSAO_EXPIRADA, tokenStorage } from './api';

describe('Cliente HTTP (services/api.ts)', () => {
  it('CTI-18 envia o token salvo no cabeçalho Authorization', async () => {
    tokenStorage.salvar('abc.def.ghi');
    const { chamadas } = simularApi({ 'GET /talhoes': [] });
    await api('/talhoes');
    expect(chamadas[0].cabecalhos.Authorization).toBe('Bearer abc.def.ghi');
  });

  it('CTI-19 erro da API vira ApiError com status, código e a mensagem do backend', async () => {
    simularApi({ 'POST /insumos/1/movimentacoes': { status: 422, corpo: { erro: 'Saldo insuficiente para Fertilizante NPK', codigo: 'SALDO_INSUFICIENTE' } } });
    const falha = await api('/insumos/1/movimentacoes', { method: 'POST', body: '{}' }).catch((e) => e);
    expect(falha).toBeInstanceOf(ApiError);
    expect(falha).toMatchObject({ status: 422, codigo: 'SALDO_INSUFICIENTE', message: 'Saldo insuficiente para Fertilizante NPK' });
  });

  it('CTI-20 erro de validação (400) mostra o primeiro campo inválido', async () => {
    simularApi({
      'POST /talhoes': { status: 400, corpo: { erro: 'Dados inválidos', codigo: 'DADOS_INVALIDOS', detalhes: [{ campo: 'areaHa', mensagem: 'A área deve ser maior que zero' }] } },
    });
    await expect(api('/talhoes', { method: 'POST', body: '{}' })).rejects.toThrow('A área deve ser maior que zero');
  });

  it('CTI-21 401 com token salvo apaga a sessão e avisa a aplicação', async () => {
    tokenStorage.salvar('token-vencido');
    simularApi({ 'GET /talhoes': { status: 401, corpo: { erro: 'Sessão expirada', codigo: 'TOKEN_EXPIRADO' } } });
    const ouvinte = vi.fn();
    window.addEventListener(EVENTO_SESSAO_EXPIRADA, ouvinte);

    await expect(api('/talhoes')).rejects.toThrow('Sessão expirada');
    expect(tokenStorage.ler()).toBeNull();
    expect((ouvinte.mock.calls[0][0] as CustomEvent).detail).toBe('Sessão expirada');
    window.removeEventListener(EVENTO_SESSAO_EXPIRADA, ouvinte);
  });

  it('CTI-22 API fora do ar vira erro SEM_CONEXAO com mensagem amigável', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(api('/talhoes')).rejects.toMatchObject({ codigo: 'SEM_CONEXAO', status: 0 });
  });
});
