import { beforeEach, describe, expect, it } from 'vitest';
import { api, criarLeitor, dia, entrar, insumoPorNome, prisma, reiniciarBanco, talhaoPorNome, usuarioPorEmail, USUARIOS } from './helpers.js';

beforeEach(reiniciarBanco);

const nomes = (corpo: { nome: string }[]) => corpo.map((item) => item.nome);

describe('Consultas, filtros e cadastros', () => {
  it('CT-81 talhões: busca por nome ou cultura, sem diferenciar maiúsculas, e filtro por status', async () => {
    const ana = await entrar(USUARIOS.ana);
    const porCultura = await api().get('/api/talhoes?busca=SOJA').set(ana).expect(200);
    expect(porCultura.body.length).toBeGreaterThan(0);
    for (const t of porCultura.body) expect(t.cultura.toLowerCase()).toContain('soja');
    const ativos = await api().get('/api/talhoes?status=ATIVO').set(ana).expect(200);
    expect(ativos.body).toHaveLength(await prisma.talhao.count({ where: { status: 'ATIVO' } }));
  });

  it('CT-82 talhões: consulta e edição parcial mudam só o campo enviado; id inexistente responde 404', async () => {
    const ana = await entrar(USUARIOS.ana);
    const a1 = await talhaoPorNome('Talhão A1');
    await api().put(`/api/talhoes/${a1.id}`).set(ana).send({ areaHa: '50,5' }).expect(200);
    const depois = await api().get(`/api/talhoes/${a1.id}`).set(ana).expect(200);
    expect(depois.body).toMatchObject({ nome: a1.nome, cultura: a1.cultura, areaHa: 50.5 });
    await api().get('/api/talhoes/999999').set(ana).expect(404);
  });

  it('CT-83 atividades: filtro por situação e por tipo; responsável inativo é recusado (422)', async () => {
    const ana = await entrar(USUARIOS.ana);
    for (const situacao of ['ATRASADA', 'AGENDADA', 'CONCLUIDA']) {
      const r = await api().get(`/api/atividades?situacao=${situacao}`).set(ana).expect(200);
      for (const a of r.body) expect(a.situacao).toBe(situacao);
    }
    const jose = await usuarioPorEmail(USUARIOS.jose);
    const a1 = await talhaoPorNome('Talhão A1');
    const r = await api().post('/api/atividades').set(ana).send({ tipo: 'ADUBACAO', talhaoId: a1.id, responsavelId: jose.id, dataPrevista: dia(3) });
    expect(r.status).toBe(422);
    expect(r.body.codigo).toBe('RESPONSAVEL_INATIVO');
  });

  it('CT-84 atividades: consulta por id e exclusão somente pelo ADMIN', async () => {
    const [ana, admin] = [await entrar(USUARIOS.ana), await entrar(USUARIOS.admin)];
    const { id } = await prisma.atividade.findFirstOrThrow({ where: { status: 'AGENDADA' } });
    await api().get(`/api/atividades/${id}`).set(ana).expect(200);
    await api().delete(`/api/atividades/${id}`).set(ana).expect(403);
    await api().delete(`/api/atividades/${id}`).set(admin).expect(204);
    await api().get(`/api/atividades/${id}`).set(admin).expect(404);
  });

  it('CT-85 estoque: resumo e filtros de status e categoria batem com a lista completa', async () => {
    const ana = await entrar(USUARIOS.ana);
    const todos = (await api().get('/api/insumos').set(ana).expect(200)).body as { nome: string; status: string; categoria: string }[];
    const resumo = (await api().get('/api/insumos/resumo').set(ana).expect(200)).body;
    const baixos = (await api().get('/api/insumos?status=BAIXO').set(ana).expect(200)).body;
    expect(resumo).toMatchObject({ totalItens: todos.length, abaixoMinimo: baixos.length });
    expect(nomes(baixos)).toEqual(nomes(todos.filter((i) => i.status === 'BAIXO')));
    const defensivos = (await api().get('/api/insumos?categoria=DEFENSIVOS').set(ana).expect(200)).body;
    expect(nomes(defensivos)).toEqual(nomes(todos.filter((i) => i.categoria === 'DEFENSIVOS')));
  });

  it('CT-86 estoque: nome repetido (409), atividade inexistente na saída (422) e histórico do insumo', async () => {
    const ana = await entrar(USUARIOS.ana);
    const npk = await insumoPorNome('Fertilizante NPK 10-10-10');
    const repetido = { nome: 'fertilizante npk 10-10-10', categoria: 'FERTILIZANTES', unidade: 'kg', estoqueMinimo: 1, custoUnitario: 1 };
    await api().post('/api/insumos').set(ana).send(repetido).expect(409);
    await api().post(`/api/insumos/${npk.id}/movimentacoes`).set(ana).send({ tipo: 'SAIDA', quantidade: 1, atividadeId: 999999 }).expect(422);
    const historico = await api().get(`/api/insumos/${npk.id}/movimentacoes`).set(ana).expect(200);
    expect(historico.body.length).toBeGreaterThan(0);
    expect((await insumoPorNome('Fertilizante NPK 10-10-10')).quantidade).toBe(npk.quantidade);
  });

  it('CT-87 alertas: cadastro manual, listas de ativos e encerrados, e talhão inexistente (422)', async () => {
    const ana = await entrar(USUARIOS.ana);
    const a1 = await talhaoPorNome('Talhão A1');
    const dados = { tipo: 'GEADA', descricao: 'Geada observada na baixada.', talhaoIds: [a1.id], inicio: dia(0), fim: dia(1) };
    const criado = await api().post('/api/alertas').set(ana).send(dados).expect(201);
    expect(criado.body).toMatchObject({ origem: 'MANUAL', severidade: 'CRITICO', situacao: 'ATIVO' });
    await api().patch(`/api/alertas/${criado.body.id}/encerrar`).set(ana).expect(200);
    const ids = async (situacao: string) => (await api().get(`/api/alertas?situacao=${situacao}`).set(ana).expect(200)).body.map((a: { id: number }) => a.id);
    expect(await ids('ativos')).not.toContain(criado.body.id);
    expect(await ids('encerrados')).toContain(criado.body.id);
    await api().post('/api/alertas').set(ana).send({ ...dados, talhaoIds: [999999] }).expect(422);
  });

  it('CT-88 diário: busca no título e no texto, filtro por categoria e exclusão pelo autor', async () => {
    const carlos = await entrar(USUARIOS.carlos);
    const busca = await api().get('/api/diario?busca=mosca').set(carlos).expect(200);
    expect(busca.body).toHaveLength(1);
    const solo = await api().get('/api/diario?categoria=SOLO').set(carlos).expect(200);
    for (const r of solo.body) expect(r.categoria).toBe('SOLO');
    const doCarlos = solo.body[0];
    await api().delete(`/api/diario/${doCarlos.id}`).set(await entrar(USUARIOS.ana)).expect(403);
    await api().delete(`/api/diario/${doCarlos.id}`).set(carlos).expect(204);
  });

  it('CT-89 a sessão é restaurada pelo token e a lista de responsáveis traz apenas usuários ativos', async () => {
    const leitor = await criarLeitor();
    const eu = await api().get('/api/auth/me').set(leitor).expect(200);
    expect(eu.body).toMatchObject({ perfil: 'LEITOR', ativo: true });
    expect(eu.body.senhaHash).toBeUndefined();
    const responsaveis = await api().get('/api/usuarios/responsaveis').set(leitor).expect(200);
    expect(nomes(responsaveis.body)).not.toContain('José Silva');
  });

  it('CT-90 o único administrador ativo não pode ser rebaixado nem mudar o próprio perfil (422)', async () => {
    const admin = await entrar(USUARIOS.admin);
    const eu = await usuarioPorEmail(USUARIOS.admin);
    const r = await api().put(`/api/usuarios/${eu.id}`).set(admin).send({ perfil: 'LEITOR' });
    expect(r.status).toBe(422);
    expect(r.body.codigo).toBe('AUTO_REBAIXAMENTO');
  });
});
