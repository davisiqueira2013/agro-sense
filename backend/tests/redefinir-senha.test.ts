import { beforeEach, describe, expect, it } from 'vitest';
import { api, entrar, reiniciarBanco, SENHA, USUARIOS, usuarioPorEmail } from './helpers.js';

beforeEach(reiniciarBanco);

describe('Esqueci minha senha — redefinição pelo administrador', () => {
  it('CT-66 o administrador gera uma senha temporária e o usuário entra com ela', async () => {
    const admin = await entrar(USUARIOS.admin);
    const ana = await usuarioPorEmail(USUARIOS.ana);
    const r = await api().post(`/api/usuarios/${ana.id}/redefinir-senha`).set(admin);
    expect(r.status).toBe(200);
    expect(r.body.senhaTemporaria).toMatch(/^[A-Za-z0-9]{10}$/);

    // A senha antiga deixa de valer e a temporária abre o sistema pedindo a troca.
    await api().post('/api/auth/login').send({ email: USUARIOS.ana, senha: SENHA }).expect(401);
    const login = await api().post('/api/auth/login').send({ email: USUARIOS.ana, senha: r.body.senhaTemporaria });
    expect(login.status).toBe(200);
    expect(login.body.usuario.trocarSenha).toBe(true);
  });

  it('CT-67 técnico não pode redefinir a senha de outra pessoa (403)', async () => {
    const carlos = await entrar(USUARIOS.carlos);
    const ana = await usuarioPorEmail(USUARIOS.ana);
    await api().post(`/api/usuarios/${ana.id}/redefinir-senha`).set(carlos).expect(403);
  });

  it('CT-68 o administrador não redefine a própria senha por essa rota (422)', async () => {
    const admin = await entrar(USUARIOS.admin);
    const eu = await usuarioPorEmail(USUARIOS.admin);
    const r = await api().post(`/api/usuarios/${eu.id}/redefinir-senha`).set(admin);
    expect(r.status).toBe(422);
    expect(r.body.codigo).toBe('AUTO_REDEFINICAO');
  });

  it('CT-69 usuário inativo não recebe senha temporária (422)', async () => {
    const admin = await entrar(USUARIOS.admin);
    const jose = await usuarioPorEmail(USUARIOS.jose);
    const r = await api().post(`/api/usuarios/${jose.id}/redefinir-senha`).set(admin);
    expect(r.status).toBe(422);
    expect(r.body.codigo).toBe('USUARIO_INATIVO');
  });
});

describe('Troca da própria senha', () => {
  it('CT-70 o usuário troca a senha temporária e o aviso de troca some', async () => {
    const admin = await entrar(USUARIOS.admin);
    const ana = await usuarioPorEmail(USUARIOS.ana);
    const { senhaTemporaria } = (await api().post(`/api/usuarios/${ana.id}/redefinir-senha`).set(admin)).body;
    const sessao = await entrar(USUARIOS.ana, senhaTemporaria);

    const r = await api().post('/api/auth/senha').set(sessao).send({ senhaAtual: senhaTemporaria, novaSenha: 'minhaNovaSenha1' });
    expect(r.status).toBe(200);
    expect(r.body.trocarSenha).toBe(false);
    expect(r.body).not.toHaveProperty('senhaHash');

    await entrar(USUARIOS.ana, 'minhaNovaSenha1');
    await api().post('/api/auth/login').send({ email: USUARIOS.ana, senha: senhaTemporaria }).expect(401);
  });

  it('CT-71 senha atual errada é recusada (422)', async () => {
    const carlos = await entrar(USUARIOS.carlos);
    const r = await api().post('/api/auth/senha').set(carlos).send({ senhaAtual: 'senhaErrada1', novaSenha: 'outraSenha123' });
    expect(r.status).toBe(422);
    expect(r.body.codigo).toBe('SENHA_ATUAL_INCORRETA');
  });

  it('CT-72 nova senha curta ou igual à atual é recusada (400)', async () => {
    const carlos = await entrar(USUARIOS.carlos);
    await api().post('/api/auth/senha').set(carlos).send({ senhaAtual: SENHA, novaSenha: '1234567' }).expect(400);
    const igual = await api().post('/api/auth/senha').set(carlos).send({ senhaAtual: SENHA, novaSenha: SENHA });
    expect(igual.status).toBe(400);
    expect(igual.body.detalhes).toContainEqual({ campo: 'novaSenha', mensagem: 'A nova senha precisa ser diferente da atual' });
  });

  it('CT-73 senha definida pelo administrador na edição também vale como temporária', async () => {
    const admin = await entrar(USUARIOS.admin);
    const carlos = await usuarioPorEmail(USUARIOS.carlos);
    await api().put(`/api/usuarios/${carlos.id}`).set(admin).send({ senha: 'temporaria123' }).expect(200);
    const login = await api().post('/api/auth/login').send({ email: USUARIOS.carlos, senha: 'temporaria123' });
    expect(login.body.usuario.trocarSenha).toBe(true);
  });

  it('CT-79 com senha temporária, a API recusa qualquer rota de dados até a troca (403)', async () => {
    const admin = await entrar(USUARIOS.admin);
    const ana = await usuarioPorEmail(USUARIOS.ana);
    const { senhaTemporaria } = (await api().post(`/api/usuarios/${ana.id}/redefinir-senha`).set(admin)).body;
    const sessao = await entrar(USUARIOS.ana, senhaTemporaria);
    const antes = await api().get('/api/talhoes').set(sessao);
    expect(antes.status).toBe(403);
    expect(antes.body.codigo).toBe('SENHA_TEMPORARIA');
    await api().post('/api/auth/senha').set(sessao).send({ senhaAtual: senhaTemporaria, novaSenha: 'minhaNovaSenha1' }).expect(200);
    await api().get('/api/talhoes').set(sessao).expect(200);
  });
});
