import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../../contexts/AuthContext';
import { comSessao, rotasBasicas, simularApi, usuarios } from '../../test/apiFalsa';
import App from '../App';

const abrirSistema = () => render(<AuthProvider><App /></AuthProvider>);
const comSenhaTemporaria = { ...usuarios.tecnico, trocarSenha: true };

describe('Esqueci minha senha', () => {
  it('CTI-08 o login explica como recuperar o acesso', async () => {
    simularApi({});
    abrirSistema();
    await userEvent.setup().click(screen.getByRole('button', { name: 'Esqueci minha senha' }));
    expect(screen.getByRole('note')).toHaveTextContent('Peça ao administrador da fazenda para redefinir a sua senha');
  });

  it('CTI-09 o login explica que a conta é criada pelo administrador', async () => {
    simularApi({});
    abrirSistema();
    const usuario = userEvent.setup();
    await usuario.click(screen.getByRole('button', { name: 'Criar conta' }));
    expect(screen.getByRole('note')).toHaveTextContent('As contas são criadas pelo administrador da fazenda');

    // Um aviso por vez: abrir o outro fecha este.
    await usuario.click(screen.getByRole('button', { name: 'Esqueci minha senha' }));
    expect(screen.getAllByRole('note')).toHaveLength(1);
    expect(screen.getByRole('note')).toHaveTextContent('redefinir a sua senha');
  });

  it('CTI-10 quem entra com senha temporária precisa criar uma senha nova antes de usar o sistema', async () => {
    comSessao();
    const { chamadas } = simularApi({
      ...rotasBasicas(comSenhaTemporaria),
      'POST /auth/senha': { ...usuarios.tecnico, trocarSenha: false },
    });
    abrirSistema();

    expect(await screen.findByRole('heading', { name: 'Crie uma nova senha' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();

    const usuario = userEvent.setup();
    await usuario.type(screen.getByLabelText('Senha temporária'), 'Kp7mQx3vRa');
    await usuario.type(screen.getByLabelText('Nova senha'), 'minhaSenha123');
    await usuario.type(screen.getByLabelText('Repita a nova senha'), 'minhaSenha123');
    await usuario.click(screen.getByRole('button', { name: 'Salvar e entrar' }));

    expect(await screen.findByRole('heading', { name: 'Dashboard', level: 1 })).toBeInTheDocument();
    expect(chamadas.find((c) => c.caminho === '/auth/senha')?.corpo).toEqual({ senhaAtual: 'Kp7mQx3vRa', novaSenha: 'minhaSenha123' });
  });

  it('CTI-11 confere a repetição e mostra o erro de senha atual incorreta', async () => {
    comSessao();
    simularApi({
      ...rotasBasicas(comSenhaTemporaria),
      'POST /auth/senha': { status: 422, corpo: { erro: 'A senha atual está incorreta', codigo: 'SENHA_ATUAL_INCORRETA' } },
    });
    abrirSistema();
    const usuario = userEvent.setup();
    await usuario.type(await screen.findByLabelText('Senha temporária'), 'errada123');
    await usuario.type(screen.getByLabelText('Nova senha'), 'minhaSenha123');
    await usuario.type(screen.getByLabelText('Repita a nova senha'), 'outraCoisa123');
    await usuario.click(screen.getByRole('button', { name: 'Salvar e entrar' }));
    expect(screen.getByText('As senhas não conferem')).toBeInTheDocument();

    await usuario.clear(screen.getByLabelText('Repita a nova senha'));
    await usuario.type(screen.getByLabelText('Repita a nova senha'), 'minhaSenha123');
    await usuario.click(screen.getByRole('button', { name: 'Salvar e entrar' }));
    expect(await screen.findByText('A senha atual está incorreta')).toBeInTheDocument();
  });
});
