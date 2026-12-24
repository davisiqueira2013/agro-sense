import { KeyRound } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { TrocarSenhaForm } from '../components/conta/TrocarSenhaForm';

/**
 * Primeiro acesso depois de uma redefinição: o usuário entrou com a senha temporária
 * e precisa criar a própria senha antes de usar o sistema.
 */
export function TrocarSenhaPage() {
  const { usuario, logout } = useAuth();

  return (
    <div className="min-h-screen bg-fundo flex flex-col items-center justify-center font-sans text-gray-200 px-4">
      <div className="bg-superficie border border-borda rounded-xl p-8 w-full max-w-md shadow-2xl space-y-5">
        <div className="flex items-start gap-3">
          <div className="p-2 border border-borda rounded-lg bg-fundo">
            <KeyRound className="w-5 h-5 text-green-500" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-titulo">Crie uma nova senha</h1>
            <p className="text-suave text-sm font-mono mt-1">
              Olá, {usuario?.nome.split(' ')[0]}. Você entrou com uma senha temporária. Defina a sua senha para continuar.
            </p>
          </div>
        </div>

        <TrocarSenhaForm
          rotuloSenhaAtual="Senha temporária"
          textoConfirmar="Salvar e entrar"
          onConcluido={() => toast.success('Senha alterada. Bem-vindo de volta!')}
        />

        <button type="button" onClick={logout} className="w-full text-center text-xs font-mono text-suave hover:text-gray-300 cursor-pointer">
          Sair e voltar para o login
        </button>
      </div>
    </div>
  );
}
