import bcrypt from 'bcryptjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api, dia, entrar, prisma, reiniciarBanco, SENHA, usuarioPorEmail, USUARIOS } from './helpers.js';

beforeEach(reiniciarBanco);
afterEach(() => vi.unstubAllGlobals());

/** Resposta do Open-Meteo com vento acima do limite da RN09 nos dois dias. */
const previsaoComVento = () =>
  new Response(
    JSON.stringify({
      current: { temperature_2m: 20, relative_humidity_2m: 60 },
      daily: { time: [dia(0), dia(1)], temperature_2m_min: [15, 15], precipitation_sum: [0, 0], wind_gusts_10m_max: [55, 55] },
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );

describe('Concorrência — requisições simultâneas', () => {
  it('CT-74 dez pedidos simultâneos para iniciar a mesma atividade: um é aceito e nove são recusados', async () => {
    const ana = await entrar(USUARIOS.ana);
    const atividade = await prisma.atividade.findFirstOrThrow({ where: { status: 'AGENDADA', tipo: { not: 'PULVERIZACAO' } } });
    const respostas = await Promise.all(
      Array.from({ length: 10 }, () => api().patch(`/api/atividades/${atividade.id}/status`).set(ana).send({ status: 'EM_ANDAMENTO' })),
    );
    expect(respostas.filter((r) => r.status === 200)).toHaveLength(1);
    expect(respostas.filter((r) => r.status === 422)).toHaveLength(9);
  });

  it('CT-75 dois administradores se desativando ao mesmo tempo: o sistema continua com um administrador ativo', async () => {
    for (let rodada = 0; rodada < 5; rodada += 1) {
      await reiniciarBanco();
      const senhaHash = await bcrypt.hash(SENHA, 4);
      const outro = await prisma.usuario.create({
        data: { nome: 'Segundo Admin', email: 'admin2@agrosense.com.br', cargo: 'Gerente', perfil: 'ADMIN', senhaHash },
      });
      const rodrigo = await usuarioPorEmail(USUARIOS.admin);
      const [tokenRodrigo, tokenOutro] = [await entrar(USUARIOS.admin), await entrar('admin2@agrosense.com.br')];
      await Promise.all([
        api().patch(`/api/usuarios/${outro.id}/status`).set(tokenRodrigo).send({ ativo: false }),
        api().patch(`/api/usuarios/${rodrigo.id}/status`).set(tokenOutro).send({ ativo: false }),
      ]);
      expect(await prisma.usuario.count({ where: { perfil: 'ADMIN', ativo: true } })).toBe(1);
    }
  });

  it('CT-76 cinco atualizações simultâneas da previsão geram um único alerta automático de vento', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => previsaoComVento()));
    const ana = await entrar(USUARIOS.ana);
    await Promise.all(Array.from({ length: 5 }, () => api().post('/api/alertas/sincronizar').set(ana).expect(200)));
    expect(await prisma.alertaClimatico.count({ where: { tipo: 'VENTO_FORTE', origem: 'PREVISAO', ativo: true } })).toBe(1);
  });
});
