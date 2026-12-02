import type { RequestHandler } from 'express';

/**
 * Proteção contra tentativas repetidas de login (força bruta).
 *
 * Conta as falhas (resposta 401) em uma janela de tempo e bloqueia com 429:
 * - por IP + e-mail: protege uma conta específica (padrão: 5 falhas em 15 min);
 * - por IP: impede testar muitas contas a partir do mesmo endereço (padrão: 20 falhas em 15 min).
 *
 * Um login bem-sucedido zera o contador daquele IP + e-mail.
 * Os contadores ficam em memória: suficiente para uma única instância da API
 * (caso do Render no plano gratuito). Com várias instâncias, trocar por Redis.
 */
export type OpcoesLimite = {
  maxPorConta?: number;
  maxPorIp?: number;
  janelaMs?: number;
  agora?: () => number;
};

type Registro = { falhas: number; expiraEm: number };

function numeroDoAmbiente(nome: string, padrao: number) {
  const valor = Number(process.env[nome]);
  return Number.isFinite(valor) && valor > 0 ? valor : padrao;
}

export function limitarTentativasLogin(opcoes: OpcoesLimite = {}): RequestHandler {
  const maxPorConta = opcoes.maxPorConta ?? numeroDoAmbiente('LOGIN_MAX_TENTATIVAS', 5);
  const maxPorIp = opcoes.maxPorIp ?? numeroDoAmbiente('LOGIN_MAX_TENTATIVAS_IP', 20);
  const janelaMs = opcoes.janelaMs ?? numeroDoAmbiente('LOGIN_JANELA_MINUTOS', 15) * 60_000;
  const agora = opcoes.agora ?? Date.now;
  const registros = new Map<string, Registro>();

  const ativo = (chave: string) => {
    const registro = registros.get(chave);
    if (registro && registro.expiraEm <= agora()) {
      registros.delete(chave);
      return undefined;
    }
    return registro;
  };

  const somarFalha = (chave: string) => {
    const registro = ativo(chave);
    if (registro) registro.falhas += 1;
    else registros.set(chave, { falhas: 1, expiraEm: agora() + janelaMs });
  };

  // Limpeza periódica para a memória não crescer com chaves vencidas.
  const limpeza = setInterval(() => {
    for (const chave of registros.keys()) ativo(chave);
  }, 60_000);
  limpeza.unref();

  return (req, res, next) => {
    const ip = req.ip ?? 'desconhecido';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const chaveIp = `ip:${ip}`;
    const chaveConta = `conta:${ip}|${email}`;

    const bloqueio = [
      { registro: ativo(chaveConta), limite: maxPorConta },
      { registro: ativo(chaveIp), limite: maxPorIp },
    ].find(({ registro, limite }) => registro && registro.falhas >= limite);

    if (bloqueio?.registro) {
      const segundos = Math.max(1, Math.ceil((bloqueio.registro.expiraEm - agora()) / 1000));
      const minutos = Math.ceil(segundos / 60);
      res.setHeader('Retry-After', String(segundos));
      res.status(429).json({
        erro: `Muitas tentativas de login. Tente novamente em ${minutos} minuto${minutos > 1 ? 's' : ''}`,
        codigo: 'MUITAS_TENTATIVAS',
        detalhes: { tenteNovamenteEmSegundos: segundos },
      });
      return;
    }

    // Registra o resultado no momento em que a resposta é montada (antes de chegar ao cliente),
    // para que a próxima tentativa já veja o contador atualizado.
    const jsonOriginal = res.json.bind(res);
    res.json = (corpo) => {
      if (res.statusCode === 401) {
        somarFalha(chaveConta);
        somarFalha(chaveIp);
      } else if (res.statusCode === 200) {
        registros.delete(chaveConta);
      }
      return jsonOriginal(corpo);
    };
    next();
  };
}
