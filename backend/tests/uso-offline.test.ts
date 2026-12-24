import { randomUUID } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { api, entrar, prisma, reiniciarBanco, USUARIOS } from './helpers.js';

beforeEach(reiniciarBanco);

const registro = { titulo: 'Foco de ferrugem', texto: 'Anotado no campo, sem sinal de internet.', categoria: 'DOENCAS' };

describe('Uso sem internet — envio do que ficou guardado no aparelho', () => {
  it('CT-77 o mesmo registro enviado várias vezes, inclusive ao mesmo tempo, é gravado uma única vez', async () => {
    const ana = await entrar(USUARIOS.ana);
    const chaveCliente = randomUUID();
    const enviar = () => api().post('/api/diario').set(ana).send({ ...registro, chaveCliente }).expect(201);
    const respostas = [...(await Promise.all([enviar(), enviar(), enviar(), enviar()])), await enviar()];
    expect(new Set(respostas.map((r) => r.body.id)).size).toBe(1);
    expect(await prisma.registroDiario.count({ where: { chaveCliente } })).toBe(1);
  });

  it('CT-78 a chave de um registro não dá acesso ao registro de outra pessoa (409)', async () => {
    const chaveCliente = randomUUID();
    await api().post('/api/diario').set(await entrar(USUARIOS.ana)).send({ ...registro, chaveCliente }).expect(201);
    const r = await api().post('/api/diario').set(await entrar(USUARIOS.carlos)).send({ ...registro, chaveCliente });
    expect(r.status).toBe(409);
    expect(r.body.codigo).toBe('CHAVE_EM_USO');
  });
});
