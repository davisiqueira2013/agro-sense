// Especificação OpenAPI 3 da API do Agro Sense, exibida pelo Swagger em /api/docs.
// Cada módulo novo deve acrescentar suas rotas em "paths".

export const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'Agro Sense API',
    version: '0.3.0',
    description:
      'API REST do Agro Sense. Todas as rotas, exceto /auth/login e /health, exigem o cabeçalho ' +
      '`Authorization: Bearer <token>`. Erros seguem o formato `{ erro, codigo, detalhes? }`.',
  },
  servers: [{ url: '/api' }],
  tags: [
    { name: 'Sistema', description: 'Estado da API e do banco de dados' },
    { name: 'Autenticação', description: 'Login e dados do usuário logado' },
    { name: 'Talhões', description: 'Áreas de cultivo da fazenda (RN03)' },
    { name: 'Atividades', description: 'Operações de campo (RN04, RN05)' },
    { name: 'Estoque', description: 'Insumos e movimentações (RN06, RN07)' },
    { name: 'Dashboard', description: 'Indicadores calculados no backend (RN08)' },
    { name: 'Alertas', description: 'Alertas climáticos e previsão do tempo via Open-Meteo (RN09)' },
    { name: 'Diário de Campo', description: 'Registros agronômicos da equipe (RN10)' },
    { name: 'Usuários', description: 'Gestão de usuários e perfis — somente ADMIN (RN02, RN11)' },
    { name: 'Relatórios', description: 'Relatórios em PDF gerados no servidor (RN12)' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      Erro: {
        type: 'object',
        required: ['erro', 'codigo'],
        properties: {
          erro: { type: 'string', example: 'Saldo insuficiente para Fertilizante NPK 10-10-10' },
          codigo: { type: 'string', example: 'SALDO_INSUFICIENTE' },
          detalhes: { description: 'Informações extras, como os campos inválidos' },
        },
      },
      Usuario: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          nome: { type: 'string', example: 'Rodrigo Figueiredo' },
          email: { type: 'string', example: 'rodrigo@agrosense.com.br' },
          cargo: { type: 'string', example: 'Administrador' },
          perfil: { type: 'string', enum: ['ADMIN', 'TECNICO', 'LEITOR'] },
          ativo: { type: 'boolean', example: true },
          trocarSenha: { type: 'boolean', example: false, description: 'true quando a senha é temporária e precisa ser trocada' },
        },
      },
      LoginEntrada: {
        type: 'object',
        required: ['email', 'senha'],
        properties: {
          email: { type: 'string', format: 'email', example: 'rodrigo@agrosense.com.br' },
          senha: { type: 'string', example: 'agrosense123' },
        },
      },
      LoginResposta: {
        type: 'object',
        properties: {
          token: { type: 'string', description: 'JWT válido por 8 horas' },
          usuario: { $ref: '#/components/schemas/Usuario' },
        },
      },
      Talhao: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          nome: { type: 'string', example: 'Talhão A1' },
          municipio: { type: 'string', example: 'Londrina' },
          uf: { type: 'string', example: 'PR' },
          cultura: { type: 'string', example: 'Soja' },
          areaHa: { type: 'number', example: 45.2 },
          status: { type: 'string', enum: ['EM_PREPARO', 'ATIVO', 'COLHIDO'] },
          latitude: { type: 'number', nullable: true, example: -23.3045 },
          longitude: { type: 'number', nullable: true, example: -51.1696 },
          temperaturaAtual: { type: 'number', nullable: true, example: 24 },
          umidadeAtual: { type: 'number', nullable: true, example: 68 },
          climaAtualizadoEm: { type: 'string', format: 'date-time', nullable: true },
          _count: { type: 'object', properties: { atividades: { type: 'integer', example: 2 } } },
        },
      },
      TalhaoEntrada: {
        type: 'object',
        required: ['nome', 'municipio', 'uf', 'cultura', 'areaHa'],
        properties: {
          nome: { type: 'string', example: 'Talhão G7' },
          municipio: { type: 'string', example: 'Apucarana' },
          uf: { type: 'string', example: 'PR' },
          cultura: { type: 'string', example: 'Café' },
          areaHa: { type: 'number', example: 22.5, description: 'Maior que zero' },
          status: { type: 'string', enum: ['EM_PREPARO', 'ATIVO', 'COLHIDO'], default: 'EM_PREPARO' },
          latitude: { type: 'number', example: -23.55 },
          longitude: { type: 'number', example: -51.46 },
        },
      },
      Atividade: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 3 },
          tipo: { type: 'string', enum: ['PLANTIO', 'PULVERIZACAO', 'ADUBACAO', 'COLHEITA', 'IRRIGACAO'] },
          status: { type: 'string', enum: ['AGENDADA', 'EM_ANDAMENTO', 'CONCLUIDA'], description: 'Status gravado' },
          situacao: {
            type: 'string',
            enum: ['AGENDADA', 'EM_ANDAMENTO', 'CONCLUIDA', 'ATRASADA'],
            description: 'Status exibido. ATRASADA é calculada pela API (RN04): não concluída e data prevista já passou',
          },
          dataPrevista: { type: 'string', format: 'date-time' },
          dataConclusao: { type: 'string', format: 'date-time', nullable: true },
          observacao: { type: 'string', nullable: true },
          talhao: { type: 'object', properties: { id: { type: 'integer' }, nome: { type: 'string', example: 'Talhão B2' } } },
          responsavel: { type: 'object', properties: { id: { type: 'integer' }, nome: { type: 'string', example: 'Carlos Mendes' } } },
        },
      },
      AtividadeEntrada: {
        type: 'object',
        required: ['tipo', 'talhaoId', 'responsavelId', 'dataPrevista'],
        properties: {
          tipo: { type: 'string', enum: ['PLANTIO', 'PULVERIZACAO', 'ADUBACAO', 'COLHEITA', 'IRRIGACAO'] },
          talhaoId: { type: 'integer', example: 1 },
          responsavelId: { type: 'integer', example: 3 },
          dataPrevista: { type: 'string', format: 'date', example: '2026-10-25' },
          observacao: { type: 'string', example: 'Aplicar no início da manhã' },
        },
      },
      Insumo: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 2 },
          nome: { type: 'string', example: 'Fertilizante NPK 10-10-10' },
          categoria: { type: 'string', enum: ['SEMENTES', 'FERTILIZANTES', 'DEFENSIVOS', 'COMBUSTIVEL'] },
          unidade: { type: 'string', example: 'kg' },
          quantidade: { type: 'number', example: 250, description: 'Saldo atual; só muda por movimentação (RN06)' },
          estoqueMinimo: { type: 'number', example: 400 },
          custoUnitario: { type: 'number', example: 4.2 },
          valorEmEstoque: { type: 'number', example: 1050 },
          status: { type: 'string', enum: ['NORMAL', 'ATENCAO', 'BAIXO'], description: 'RN07: BAIXO ≤ mínimo; ATENCAO ≤ 1,5 × mínimo' },
        },
      },
      InsumoEntrada: {
        type: 'object',
        required: ['nome', 'categoria', 'unidade', 'estoqueMinimo', 'custoUnitario'],
        properties: {
          nome: { type: 'string', example: 'Adubo Foliar Boro' },
          categoria: { type: 'string', enum: ['SEMENTES', 'FERTILIZANTES', 'DEFENSIVOS', 'COMBUSTIVEL'] },
          unidade: { type: 'string', example: 'L' },
          estoqueMinimo: { type: 'number', example: 20 },
          custoUnitario: { type: 'number', example: 35.9 },
          quantidadeInicial: { type: 'number', example: 25, description: 'Só no cadastro; vira uma ENTRADA' },
        },
      },
      MovimentacaoEntrada: {
        type: 'object',
        required: ['tipo', 'quantidade'],
        properties: {
          tipo: { type: 'string', enum: ['ENTRADA', 'SAIDA'] },
          quantidade: { type: 'number', example: 50 },
          custoUnitario: { type: 'number', example: 4.5, description: 'Opcional; padrão = custo atual do insumo' },
          atividadeId: { type: 'integer', description: 'Opcional; atividade que consumiu o insumo' },
        },
      },
      AlertaClimatico: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          tipo: { type: 'string', enum: ['GEADA', 'CHUVA_INTENSA', 'VENTO_FORTE'] },
          severidade: { type: 'string', enum: ['CRITICO', 'ATENCAO', 'AVISO'] },
          titulo: { type: 'string', example: 'Vento Forte' },
          descricao: { type: 'string' },
          inicio: { type: 'string', format: 'date-time' },
          fim: { type: 'string', format: 'date-time', nullable: true },
          origem: { type: 'string', enum: ['MANUAL', 'PREVISAO'], description: 'PREVISAO = gerado pela sincronização com o Open-Meteo' },
          situacao: { type: 'string', enum: ['ATIVO', 'ENCERRADO'] },
          todaFazenda: { type: 'boolean' },
          talhoes: { type: 'array', items: { type: 'object', properties: { id: { type: 'integer' }, nome: { type: 'string' } } } },
        },
      },
      Health: {
        type: 'object',
        properties: {
          status: { type: 'string', example: 'ok' },
          servico: { type: 'string', example: 'agro-sense-api' },
          banco: { type: 'string', example: 'conectado' },
          horario: { type: 'string', format: 'date-time' },
        },
      },
    },
  },
  paths: {
    '/auth/login': {
      post: {
        tags: ['Autenticação'],
        summary: 'Valida e-mail e senha e devolve o token de acesso (RN01)',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginEntrada' } } } },
        responses: {
          '200': { description: 'Login realizado', content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginResposta' } } } },
          '400': { description: 'Dados inválidos', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
          '401': { description: 'E-mail ou senha inválidos', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
          '403': { description: 'Usuário inativo', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
          '429': { description: 'Muitas tentativas de login com falha. Aguarde o tempo indicado no cabeçalho Retry-After', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
        },
      },
    },
    '/auth/senha': {
      post: {
        tags: ['Autenticação'],
        summary: 'O usuário logado troca a própria senha',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['senhaAtual', 'novaSenha'], properties: { senhaAtual: { type: 'string' }, novaSenha: { type: 'string', minLength: 8 } } } } } },
        responses: {
          '200': { description: 'Senha alterada', content: { 'application/json': { schema: { $ref: '#/components/schemas/Usuario' } } } },
          '400': { description: 'Nova senha curta ou igual à atual', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
          '422': { description: 'Senha atual incorreta', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
        },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Autenticação'],
        summary: 'Dados do usuário dono do token',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Usuário logado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Usuario' } } } },
          '401': { description: 'Token ausente, inválido ou expirado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
        },
      },
    },
    '/talhoes': {
      get: {
        tags: ['Talhões'],
        summary: 'Lista os talhões, com busca por nome ou cultura',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'busca', in: 'query', schema: { type: 'string' }, description: 'Parte do nome ou da cultura' },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['EM_PREPARO', 'ATIVO', 'COLHIDO'] } },
        ],
        responses: {
          '200': { description: 'Lista de talhões', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Talhao' } } } } },
          '401': { description: 'Não autenticado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
        },
      },
      post: {
        tags: ['Talhões'],
        summary: 'Cadastra um talhão (ADMIN, TECNICO)',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/TalhaoEntrada' } } } },
        responses: {
          '201': { description: 'Talhão criado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Talhao' } } } },
          '400': { description: 'Dados inválidos (ex.: área zero)', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
          '403': { description: 'Perfil sem permissão', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
          '409': { description: 'Já existe talhão com esse nome', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
        },
      },
    },
    '/talhoes/{id}': {
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
      get: {
        tags: ['Talhões'],
        summary: 'Detalhe de um talhão',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Talhão', content: { 'application/json': { schema: { $ref: '#/components/schemas/Talhao' } } } },
          '404': { description: 'Não encontrado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
        },
      },
      put: {
        tags: ['Talhões'],
        summary: 'Edita um talhão (ADMIN, TECNICO)',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/TalhaoEntrada' } } } },
        responses: {
          '200': { description: 'Talhão atualizado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Talhao' } } } },
          '400': { description: 'Dados inválidos', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
          '404': { description: 'Não encontrado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
          '409': { description: 'Nome já usado por outro talhão', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
        },
      },
      delete: {
        tags: ['Talhões'],
        summary: 'Exclui um talhão sem atividades (ADMIN)',
        security: [{ bearerAuth: [] }],
        responses: {
          '204': { description: 'Excluído' },
          '403': { description: 'Perfil sem permissão', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
          '404': { description: 'Não encontrado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
          '409': { description: 'Talhão possui atividades (RN03)', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
        },
      },
    },
    '/': {
      get: {
        tags: ['Sistema'],
        summary: 'Página inicial da API (nome, versão e links)',
        responses: { '200': { description: 'Informações da API' } },
      },
    },
    '/atividades': {
      get: {
        tags: ['Atividades'],
        summary: 'Lista atividades (atrasadas primeiro) com filtros',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'situacao', in: 'query', schema: { type: 'string', enum: ['AGENDADA', 'EM_ANDAMENTO', 'CONCLUIDA', 'ATRASADA'] } },
          { name: 'tipo', in: 'query', schema: { type: 'string', enum: ['PLANTIO', 'PULVERIZACAO', 'ADUBACAO', 'COLHEITA', 'IRRIGACAO'] } },
          { name: 'talhaoId', in: 'query', schema: { type: 'integer' } },
        ],
        responses: { '200': { description: 'Lista de atividades', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Atividade' } } } } } },
      },
      post: {
        tags: ['Atividades'],
        summary: 'Agenda uma atividade (ADMIN, TECNICO)',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/AtividadeEntrada' } } } },
        responses: {
          '201': { description: 'Atividade criada', content: { 'application/json': { schema: { $ref: '#/components/schemas/Atividade' } } } },
          '400': { description: 'Dados inválidos', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
          '409': { description: 'RN05: pulverização com alerta de vento forte no talhão', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
          '422': { description: 'Talhão inexistente ou responsável inativo', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
        },
      },
    },
    '/atividades/{id}': {
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
      get: { tags: ['Atividades'], summary: 'Detalhe da atividade', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Atividade', content: { 'application/json': { schema: { $ref: '#/components/schemas/Atividade' } } } }, '404': { description: 'Não encontrada', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } } } },
      put: {
        tags: ['Atividades'],
        summary: 'Edita uma atividade não concluída (ADMIN, TECNICO)',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/AtividadeEntrada' } } } },
        responses: { '200': { description: 'Atividade', content: { 'application/json': { schema: { $ref: '#/components/schemas/Atividade' } } } }, '409': { description: 'RN05: pulverização com alerta de vento forte no talhão', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } }, '422': { description: 'Atividade já concluída', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } } },
      },
      delete: { tags: ['Atividades'], summary: 'Exclui a atividade (ADMIN)', security: [{ bearerAuth: [] }], responses: { '204': { description: 'Excluída' }, '404': { description: 'Não encontrada', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } } } },
    },
    '/atividades/{id}/status': {
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
      patch: {
        tags: ['Atividades'],
        summary: 'Inicia ou conclui a atividade (RN04) — ADMIN, TECNICO',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { type: 'object', properties: { status: { type: 'string', enum: ['EM_ANDAMENTO', 'CONCLUIDA'] } } } } },
        },
        responses: { '200': { description: 'Atividade', content: { 'application/json': { schema: { $ref: '#/components/schemas/Atividade' } } } }, '409': { description: 'RN05: iniciar pulverização com vento forte', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } }, '422': { description: 'Transição inválida (ex.: já concluída)', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } } },
      },
    },
    '/insumos': {
      get: {
        tags: ['Estoque'],
        summary: 'Lista insumos com status calculado (RN07)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'busca', in: 'query', schema: { type: 'string' } },
          { name: 'categoria', in: 'query', schema: { type: 'string', enum: ['SEMENTES', 'FERTILIZANTES', 'DEFENSIVOS', 'COMBUSTIVEL'] } },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['NORMAL', 'ATENCAO', 'BAIXO'] } },
        ],
        responses: { '200': { description: 'Lista', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Insumo' } } } } } },
      },
      post: {
        tags: ['Estoque'],
        summary: 'Cadastra insumo (ADMIN, TECNICO)',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/InsumoEntrada' } } } },
        responses: { '201': { description: 'Insumo criado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Insumo' } } } }, '400': { description: 'Dados inválidos', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } }, '409': { description: 'Nome já cadastrado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } } },
      },
    },
    '/insumos/resumo': {
      get: {
        tags: ['Estoque'],
        summary: 'Totais dos cards: itens, abaixo do mínimo, em atenção e valor estimado',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Resumo do estoque' } },
      },
    },
    '/insumos/{id}': {
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
      get: { tags: ['Estoque'], summary: 'Detalhe do insumo', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Insumo', content: { 'application/json': { schema: { $ref: '#/components/schemas/Insumo' } } } }, '404': { description: 'Não encontrado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } } } },
      put: {
        tags: ['Estoque'],
        summary: 'Edita dados do insumo — não altera a quantidade (ADMIN, TECNICO)',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/InsumoEntrada' } } } },
        responses: { '200': { description: 'Insumo atualizado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Insumo' } } } }, '409': { description: 'Nome já cadastrado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } } },
      },
    },
    '/insumos/{id}/movimentacoes': {
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
      get: { tags: ['Estoque'], summary: 'Histórico de movimentações (50 mais recentes)', security: [{ bearerAuth: [] }], responses: { '200': { description: 'Movimentações' } } },
      post: {
        tags: ['Estoque'],
        summary: 'Registra entrada ou saída em transação (RN06) — ADMIN, TECNICO',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/MovimentacaoEntrada' } } } },
        responses: { '201': { description: 'Insumo com o novo saldo', content: { 'application/json': { schema: { $ref: '#/components/schemas/Insumo' } } } }, '400': { description: 'Quantidade inválida', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } }, '422': { description: 'Saldo insuficiente (RN06)', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } } },
      },
    },
    '/dashboard/resumo': {
      get: {
        tags: ['Dashboard'],
        summary: 'Indicadores: talhões, alertas ativos, gasto do mês, insumos críticos, atividades e alertas rápidos',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Resumo calculado a partir do banco' } },
      },
    },
    '/dashboard/custos': {
      get: {
        tags: ['Dashboard'],
        summary: 'Custos de compra por mês e categoria de insumo (soma das ENTRADAS)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'meses', in: 'query', schema: { type: 'integer', default: 6, minimum: 1, maximum: 24 } }],
        responses: { '200': { description: 'Série mensal com SEMENTES, FERTILIZANTES, DEFENSIVOS, COMBUSTIVEL e total' } },
      },
    },
    '/alertas': {
      get: {
        tags: ['Alertas'],
        summary: 'Lista alertas ativos, encerrados ou todos',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'situacao', in: 'query', schema: { type: 'string', enum: ['ativos', 'encerrados', 'todos'], default: 'ativos' } }],
        responses: { '200': { description: 'Alertas (mais graves primeiro)', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/AlertaClimatico' } } } } } },
      },
      post: {
        tags: ['Alertas'],
        summary: 'Registra um alerta manual (ADMIN, TECNICO)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['tipo', 'descricao', 'talhaoIds', 'inicio'],
                properties: {
                  tipo: { type: 'string', enum: ['GEADA', 'CHUVA_INTENSA', 'VENTO_FORTE'] },
                  severidade: { type: 'string', enum: ['CRITICO', 'ATENCAO', 'AVISO'], description: 'Padrão conforme o tipo' },
                  descricao: { type: 'string', example: 'Rajadas observadas no campo pela equipe' },
                  talhaoIds: { type: 'array', items: { type: 'integer' }, example: [1, 3] },
                  inicio: { type: 'string', format: 'date', example: '2026-10-18' },
                  fim: { type: 'string', format: 'date', example: '2026-10-19' },
                },
              },
            },
          },
        },
        responses: { '201': { description: 'Alerta criado', content: { 'application/json': { schema: { $ref: '#/components/schemas/AlertaClimatico' } } } }, '400': { description: 'Dados inválidos', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } }, '422': { description: 'Talhão inexistente', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } } },
      },
    },
    '/alertas/sincronizar': {
      post: {
        tags: ['Alertas'],
        summary: 'RN09: consulta o Open-Meteo, atualiza o clima dos talhões e cria/atualiza/encerra alertas automáticos (ADMIN, TECNICO)',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Resumo: talhões consultados, falhas e alertas criados/atualizados/encerrados' },
          '422': { description: 'Nenhum talhão com coordenadas', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
          '502': { description: 'Open-Meteo indisponível', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
        },
      },
    },
    '/alertas/{id}/encerrar': {
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
      patch: {
        tags: ['Alertas'],
        summary: 'Encerra um alerta (ADMIN, TECNICO)',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Alerta encerrado', content: { 'application/json': { schema: { $ref: '#/components/schemas/AlertaClimatico' } } } }, '404': { description: 'Não encontrado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } }, '422': { description: 'Já encerrado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } } },
      },
    },
    '/relatorios': {
      get: {
        tags: ['Relatórios'],
        summary: 'Lista os relatórios gerados (mais recentes primeiro, sem o conteúdo do PDF)',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Relatórios com tipo, período, tamanho e autor' } },
      },
      post: {
        tags: ['Relatórios'],
        summary: 'Gera um relatório em PDF no servidor e o grava no banco (RN12) — ADMIN, TECNICO',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['tipo', 'inicio', 'fim'], properties: {
            tipo: { type: 'string', enum: ['CUSTOS', 'ATIVIDADES', 'ESTOQUE'] },
            inicio: { type: 'string', format: 'date', example: '2026-08-01' },
            fim: { type: 'string', format: 'date', example: '2026-10-31' },
          } } } } },
        responses: { '201': { description: 'Relatório gerado' }, '400': { description: 'Dados inválidos', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } }, '403': { description: 'Perfil sem permissão', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } }, '422': { description: 'Período inválido (fim antes do início) ou maior que 366 dias', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } } },
      },
    },
    '/relatorios/{id}/pdf': {
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
      get: {
        tags: ['Relatórios'],
        summary: 'Baixa o PDF gravado do relatório',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Arquivo PDF', content: { 'application/pdf': { schema: { type: 'string', format: 'binary' } } } }, '404': { description: 'Não encontrado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } } },
      },
    },
    '/relatorios/{id}': {
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
      delete: {
        tags: ['Relatórios'],
        summary: 'Exclui um relatório — ADMIN',
        security: [{ bearerAuth: [] }],
        responses: { '204': { description: 'Excluído' }, '403': { description: 'Perfil sem permissão', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } }, '404': { description: 'Não encontrado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } } },
      },
    },
    '/diario': {
      get: {
        tags: ['Diário de Campo'],
        summary: 'Lista registros (mais recentes primeiro)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'busca', in: 'query', schema: { type: 'string' }, description: 'Título ou texto' },
          { name: 'categoria', in: 'query', schema: { type: 'string', enum: ['PRAGAS', 'SOLO', 'CLIMA', 'DOENCAS', 'GERAL'] } },
          { name: 'talhaoId', in: 'query', schema: { type: 'integer' } },
        ],
        responses: { '200': { description: 'Registros com autor e talhão' } },
      },
      post: {
        tags: ['Diário de Campo'],
        summary: 'Cria registro; o autor é o usuário do token (RN10) — ADMIN, TECNICO',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['titulo', 'texto'], properties: {
            titulo: { type: 'string', example: 'Identificação de praga inicial' },
            texto: { type: 'string', example: 'Foco de mosca-branca nas bordaduras do talhão.' },
            categoria: { type: 'string', enum: ['PRAGAS', 'SOLO', 'CLIMA', 'DOENCAS', 'GERAL'], default: 'GERAL' },
            talhaoId: { type: 'integer', nullable: true },
            data: { type: 'string', format: 'date', description: 'Padrão: agora' },
            chaveCliente: { type: 'string', format: 'uuid', description: 'Gerada no aparelho para registros feitos sem internet; repetir o envio não duplica' },
          } } } } },
        responses: { '201': { description: 'Registro criado' }, '400': { description: 'Dados inválidos', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } }, '422': { description: 'Talhão inexistente', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } } },
      },
    },
    '/diario/{id}': {
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
      put: {
        tags: ['Diário de Campo'],
        summary: 'Edita registro — só o autor ou ADMIN (RN10)',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', required: ['titulo', 'texto'], properties: {
            titulo: { type: 'string', example: 'Identificação de praga inicial' },
            texto: { type: 'string', example: 'Foco de mosca-branca nas bordaduras do talhão.' },
            categoria: { type: 'string', enum: ['PRAGAS', 'SOLO', 'CLIMA', 'DOENCAS', 'GERAL'], default: 'GERAL' },
            talhaoId: { type: 'integer', nullable: true },
            data: { type: 'string', format: 'date', description: 'Padrão: agora' },
          } } } } },
        responses: { '200': { description: 'Registro atualizado' }, '403': { description: 'Não é o autor nem ADMIN', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } }, '404': { description: 'Não encontrado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } } },
      },
      delete: {
        tags: ['Diário de Campo'],
        summary: 'Exclui registro — só o autor ou ADMIN (RN10)',
        security: [{ bearerAuth: [] }],
        responses: { '204': { description: 'Excluído' }, '403': { description: 'Não é o autor nem ADMIN', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } }, '404': { description: 'Não encontrado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } } },
      },
    },
    '/usuarios': {
      get: {
        tags: ['Usuários'],
        summary: 'Lista usuários (ADMIN)',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Usuários', content: { 'application/json': { schema: { type: 'array', items: { $ref: '#/components/schemas/Usuario' } } } } }, '403': { description: 'Não é ADMIN', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } } },
      },
      post: {
        tags: ['Usuários'],
        summary: 'Cadastra usuário — e-mail único, senha ≥ 8 caracteres (RN11)',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: {
            nome: { type: 'string', example: 'Marina Costa' },
            email: { type: 'string', format: 'email', example: 'marina@agrosense.com.br' },
            cargo: { type: 'string', example: 'Técnica Agrícola' },
            perfil: { type: 'string', enum: ['ADMIN', 'TECNICO', 'LEITOR'] },
            senha: { type: 'string', minLength: 8, example: 'campo2026' },
          } } } } },
        responses: { '201': { description: 'Usuário criado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Usuario' } } } }, '400': { description: 'Dados inválidos', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } }, '409': { description: 'E-mail já cadastrado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } } },
      },
    },
    '/usuarios/{id}': {
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
      put: {
        tags: ['Usuários'],
        summary: 'Edita usuário; senha opcional para redefinir (ADMIN)',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: {
            nome: { type: 'string', example: 'Marina Costa' },
            email: { type: 'string', format: 'email', example: 'marina@agrosense.com.br' },
            cargo: { type: 'string', example: 'Técnica Agrícola' },
            perfil: { type: 'string', enum: ['ADMIN', 'TECNICO', 'LEITOR'] },
            senha: { type: 'string', minLength: 8, example: 'campo2026' },
          } } } } },
        responses: { '200': { description: 'Usuário atualizado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Usuario' } } } }, '409': { description: 'E-mail já cadastrado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } }, '422': { description: 'Remover o próprio perfil de ADMIN ou o último ADMIN', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } } },
      },
    },
    '/usuarios/{id}/status': {
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
      patch: {
        tags: ['Usuários'],
        summary: 'Ativa ou desativa — o usuário desativado perde o acesso na hora (ADMIN)',
        security: [{ bearerAuth: [] }],
        requestBody: { required: true, content: { 'application/json': { schema: { type: 'object', properties: { ativo: { type: 'boolean' } } } } } },
        responses: { '200': { description: 'Status alterado', content: { 'application/json': { schema: { $ref: '#/components/schemas/Usuario' } } } }, '422': { description: 'Desativar a própria conta ou o último ADMIN (RN11)', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } } },
      },
    },
    '/usuarios/{id}/redefinir-senha': {
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
      post: {
        tags: ['Usuários'],
        summary: 'Gera uma senha temporária para quem esqueceu a senha (ADMIN)',
        description: 'A senha temporária volta uma única vez. No próximo acesso o usuário precisa criar uma nova.',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Senha temporária gerada', content: { 'application/json': { schema: { type: 'object', properties: { senhaTemporaria: { type: 'string', example: 'Kp7mQx3vRa' } } } } } },
          '422': { description: 'Redefinir a própria senha ou usuário inativo', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
        },
      },
    },
    '/usuarios/responsaveis': {
      get: {
        tags: ['Usuários'],
        summary: 'Usuários ativos que podem ser responsáveis por atividades',
        security: [{ bearerAuth: [] }],
        responses: { '200': { description: 'Lista com id, nome e cargo' } },
      },
    },
    '/health': {
      get: {
        tags: ['Sistema'],
        summary: 'Verifica se a API e o banco de dados estão respondendo',
        responses: {
          '200': { description: 'API e banco no ar', content: { 'application/json': { schema: { $ref: '#/components/schemas/Health' } } } },
          '503': { description: 'Banco de dados indisponível', content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } } },
        },
      },
    },
  },
};
