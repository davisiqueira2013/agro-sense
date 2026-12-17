import { useState, type FormEvent } from 'react';
import { Leaf, Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { ApiError } from '../../services/api';

/** Validação simples do formato; a API valida de novo (zod). */
const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputClass =
  'w-full bg-[#08100A] border border-[#1A2E20] text-gray-200 text-sm rounded-lg p-3 focus:outline-none focus:border-green-500 transition-colors font-mono placeholder-[#3E5A45]';

export function LoginPage() {
  const { login, aviso } = useAuth();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  // Qual aviso está aberto abaixo do formulário: "Esqueci minha senha" ou "Criar conta".
  const [ajuda, setAjuda] = useState<'senha' | 'conta' | null>(null);
  const alternarAjuda = (qual: 'senha' | 'conta') => setAjuda((atual) => (atual === qual ? null : qual));

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault();
    if (!email.trim() || !senha) {
      setErro('Informe e-mail e senha.');
      return;
    }
    if (!EMAIL_VALIDO.test(email.trim())) {
      setErro('Informe um e-mail válido (ex.: nome@agrosense.com.br).');
      return;
    }
    setErro('');
    setEnviando(true);
    try {
      // POST /api/auth/login — em caso de sucesso o AuthContext abre o sistema.
      await login(email.trim(), senha);
    } catch (falha) {
      setErro(falha instanceof ApiError ? falha.message : 'Não foi possível entrar. Tente novamente.');
      setEnviando(false);
    }
  };

  const mensagem = erro || aviso;

  return (
    <div className="min-h-screen bg-[#08100A] flex flex-col items-center justify-center font-sans text-gray-200 px-4">
      <div className="flex flex-col items-center mb-8">
        <div className="p-3 border border-[#1A2E20] rounded-xl bg-[#0C170F] mb-4 shadow-lg">
          <Leaf className="w-8 h-8 text-green-500" />
        </div>
        <h1 className="text-3xl font-bold text-white tracking-wide font-mono">Agro Sense</h1>
        <p className="text-[#5C8065] text-sm mt-1 font-mono">Gestão de campo inteligente</p>
      </div>

      <form onSubmit={enviar} noValidate className="bg-[#0C170F] border border-[#1A2E20] rounded-xl p-8 w-full max-w-md shadow-2xl space-y-5">
        <div>
          <label htmlFor="email" className="block text-xs font-mono text-[#5C8065] mb-2 uppercase tracking-wider">
            E-mail
          </label>
          <input
            id="email"
            type="email"
            autoComplete="username"
            placeholder="seu.nome@agrosense.com.br"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="senha" className="block text-xs font-mono text-[#5C8065] mb-2 uppercase tracking-wider">
            Senha
          </label>
          <input
            id="senha"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            className={inputClass}
          />
        </div>

        {mensagem && (
          <p role="alert" className={`text-sm font-mono ${erro ? 'text-red-400' : 'text-yellow-500'}`}>
            {mensagem}
          </p>
        )}

        <button
          type="submit"
          disabled={enviando}
          className="w-full flex items-center justify-center gap-2 bg-[#4CAF50] hover:bg-[#43A047] text-white font-semibold rounded-lg p-3 mt-4 transition-colors cursor-pointer shadow-lg disabled:opacity-70 disabled:cursor-wait"
        >
          {enviando && <Loader2 size={18} className="animate-spin" />}
          {enviando ? 'Entrando...' : 'Entrar'}
        </button>

        <div className="flex justify-center gap-6">
          <button type="button" onClick={() => alternarAjuda('senha')} aria-expanded={ajuda === 'senha'}
            className="text-xs font-mono text-[#5C8065] hover:text-green-400 underline-offset-4 hover:underline cursor-pointer">
            Esqueci minha senha
          </button>
          <button type="button" onClick={() => alternarAjuda('conta')} aria-expanded={ajuda === 'conta'}
            className="text-xs font-mono text-[#5C8065] hover:text-green-400 underline-offset-4 hover:underline cursor-pointer">
            Criar conta
          </button>
        </div>
        {ajuda === 'senha' && (
          <div role="note" className="p-3 rounded-lg border border-[#1A2E20] bg-[#08100A] text-sm text-gray-300 space-y-1">
            <p>Peça ao administrador da fazenda para redefinir a sua senha em Usuários.</p>
            <p className="text-[#5C8065] font-mono text-xs">Ele gera uma senha temporária. Entre com ela e o sistema pede para você criar uma senha nova.</p>
          </div>
        )}
        {ajuda === 'conta' && (
          <div role="note" className="p-3 rounded-lg border border-[#1A2E20] bg-[#08100A] text-sm text-gray-300 space-y-1">
            <p>As contas são criadas pelo administrador da fazenda. Peça para ele cadastrar você em Usuários.</p>
            <p className="text-[#5C8065] font-mono text-xs">Ele define o seu perfil de acesso (Administrador, Técnico ou Leitor) e uma senha inicial. Assim os dados da fazenda ficam protegidos.</p>
          </div>
        )}
      </form>
    </div>
  );
}
