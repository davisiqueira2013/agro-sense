import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { criarApp } from '../src/app.js';
import { reiniciarBanco, SENHA, USUARIOS } from './helpers.js';

beforeAll(reiniciarBanco);

/** App próprio para cada teste, com relógio controlado e limites pequenos. */
function appComLimite(opcoes: { maxPorConta?: number; maxPorIp?: number } = {}) {
  let instante = Date.now();
  const app = criarApp({ limiteLogin: { maxPorConta: 3, maxPorIp: 10, janelaMs: 15 * 60_000, agora: () => instante, ...opcoes } });
  return {
    login: (email: string, senha: string) => request(app).post('/api/auth/login').send({ email, senha }),
    avancarMinutos: (minutos: number) => { instante += minutos * 60_000; },
  };
}

describe('Segurança — limite de tentativas de login', () => {
  it('CT-60 após 3 senhas erradas a conta é bloqueada com 429, mesmo com a senha certa', async () => {
    const { login } = appComLimite();
    for (let i = 0; i < 3; i++) await login(USUARIOS.admin, 'errada').expect(401);

    const r = await login(USUARIOS.admin, SENHA);
    expect(r.status).toBe(429);
    expect(r.body.codigo).toBe('MUITAS_TENTATIVAS');
    expect(Number(r.headers['retry-after'])).toBeGreaterThan(0);
  });

  it('CT-61 o bloqueio termina quando a janela de tempo passa', async () => {
    const { login, avancarMinutos } = appComLimite();
    for (let i = 0; i < 3; i++) await login(USUARIOS.admin, 'errada').expect(401);
    await login(USUARIOS.admin, SENHA).expect(429);

    avancarMinutos(16);
    await login(USUARIOS.admin, SENHA).expect(200);
  });

  it('CT-62 login certo zera o contador e o bloqueio de uma conta não afeta outra', async () => {
    const { login } = appComLimite();
    await login(USUARIOS.admin, 'errada').expect(401);
    await login(USUARIOS.admin, 'errada').expect(401);
    await login(USUARIOS.admin, SENHA).expect(200); // zera
    await login(USUARIOS.admin, 'errada').expect(401);
    await login(USUARIOS.admin, 'errada').expect(401);
    await login(USUARIOS.admin, SENHA).expect(200);

    for (let i = 0; i < 3; i++) await login(USUARIOS.ana, 'errada').expect(401);
    await login(USUARIOS.ana, SENHA).expect(429);
    await login(USUARIOS.admin, SENHA).expect(200);
  });

  it('CT-63 o mesmo IP testando muitos e-mails diferentes também é bloqueado', async () => {
    const { login } = appComLimite({ maxPorConta: 100, maxPorIp: 5 });
    for (let i = 0; i < 5; i++) await login(`tentativa${i}@exemplo.com`, 'qualquer').expect(401);
    const r = await login(USUARIOS.carlos, SENHA);
    expect(r.status).toBe(429);
  });
});
