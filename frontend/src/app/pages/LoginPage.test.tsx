import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../../contexts/AuthContext';
import { comSessao, rotasBasicas, simularApi, usuarios } from '../../test/apiFalsa';
import App from '../App';

const abrirSistema = () => render(<AuthProvider><App /></AuthProvider>);

async function preencherLogin(email: string, senha: string) {
  const usuario = userEvent.setup();
  if (email) await usuario.type(screen.getByLabelText('E-mail'), email);
  if (senha) await usuario.type(screen.getByLabelText('Senha'), senha);
  await usuario.click(screen.getByRole('button', { name: 'Entrar' }));
}

describe('Tela de login e sessão (RN01)', () => {
  it('CTI-01 valida campos vazios e e-mail inválido antes de chamar a API', async () => {
    const { chamadas } = simularApi({});
    abrirSistema();

    await preencherLogin('', '');
    expect(screen.getByRole('alert')).toHaveTextContent('Informe e-mail e senha.');

    await preencherLogin('rodrigo', 'agrosense123');
    expect(screen.getByRole('alert')).toHaveTextContent('Informe um e-mail válido');
    expect(chamadas).toHaveLength(0);
  });

  it('CTI-02 mostra a mensagem da API quando a senha está errada', async () => {
    simularApi({ 'POST /auth/login': { status: 401, corpo: { erro: 'E-mail ou senha inválidos', codigo: 'CREDENCIAIS_INVALIDAS' } } });
    abrirSistema();
    await preencherLogin(usuarios.admin.email, 'errada');
    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha inválidos');
  });

  it('CTI-03 mostra o bloqueio por excesso de tentativas (429)', async () => {
    simularApi({
      'POST /auth/login': { status: 429, corpo: { erro: 'Muitas tentativas de login. Tente novamente em 15 minutos', codigo: 'MUITAS_TENTATIVAS' } },
    });
    abrirSistema();
    await preencherLogin(usuarios.admin.email, 'agrosense123');
    expect(await screen.findByRole('alert')).toHaveTextContent('Muitas tentativas de login');
  });

  it('CTI-04 login certo abre o Dashboard, salva o token e mostra o menu do perfil', async () => {
    const { chamadas } = simularApi({ ...rotasBasicas(usuarios.admin), 'POST /auth/login': { token: 'token-novo', usuario: usuarios.admin } });
    abrirSistema();
    await preencherLogin(` ${usuarios.admin.email} `, 'agrosense123');

    expect(await screen.findByRole('heading', { name: 'Dashboard', level: 1 })).toBeInTheDocument();
    expect(localStorage.getItem('agrosense:token')).toBe('token-novo');
    expect(chamadas.find((c) => c.caminho === '/auth/login')?.corpo).toEqual({ email: usuarios.admin.email, senha: 'agrosense123' });
    const menu = screen.getByRole('navigation');
    expect(within(menu).getByText('Usuários')).toBeInTheDocument();
  });

  it('CTI-05 LEITOR não vê o menu Usuários', async () => {
    comSessao();
    simularApi(rotasBasicas(usuarios.leitor));
    abrirSistema();
    const menu = await screen.findByRole('navigation');
    expect(within(menu).getByText('Estoque')).toBeInTheDocument();
    expect(within(menu).queryByText('Usuários')).not.toBeInTheDocument();
  });

  it('CTI-06 token salvo que a API recusa volta para a tela de login', async () => {
    comSessao();
    simularApi({ 'GET /auth/me': { status: 401, corpo: { erro: 'Token inválido', codigo: 'TOKEN_INVALIDO' } } });
    abrirSistema();
    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument();
    expect(localStorage.getItem('agrosense:token')).toBeNull();
  });

  it('CTI-07 Sair encerra a sessão', async () => {
    comSessao();
    simularApi(rotasBasicas(usuarios.tecnico));
    abrirSistema();
    const usuario = userEvent.setup();
    await usuario.click(await screen.findByRole('button', { name: /sair/i }));
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeInTheDocument();
    expect(localStorage.getItem('agrosense:token')).toBeNull();
  });
});
