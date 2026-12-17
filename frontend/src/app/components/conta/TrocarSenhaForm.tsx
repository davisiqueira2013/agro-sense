import { useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { ApiError, errosDeCampo } from '../../../services/api';
import { authService } from '../../../services/authService';
import { ErroCampo, ErroFormulario, inputClass, labelClass } from '../shared/Formulario';

type Erros = Partial<Record<'senhaAtual' | 'novaSenha' | 'confirmacao', string>>;

type Props = {
  /** Rótulo do campo da senha atual (no primeiro acesso é a senha temporária). */
  rotuloSenhaAtual?: string;
  textoConfirmar?: string;
  onConcluido: () => void;
  onCancelar?: () => void;
};

/** Formulário de troca da própria senha (POST /api/auth/senha). */
export function TrocarSenhaForm({ rotuloSenhaAtual = 'Senha atual', textoConfirmar = 'Salvar nova senha', onConcluido, onCancelar }: Props) {
  const { atualizarUsuario } = useAuth();
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erros, setErros] = useState<Erros>({});
  const [erroGeral, setErroGeral] = useState('');
  const [enviando, setEnviando] = useState(false);

  const enviar = async (evento: FormEvent) => {
    evento.preventDefault();
    const novos: Erros = {};
    if (!senhaAtual) novos.senhaAtual = `Informe a ${rotuloSenhaAtual.toLowerCase()}`;
    if (novaSenha.length < 8) novos.novaSenha = 'A senha deve ter no mínimo 8 caracteres';
    else if (novaSenha === senhaAtual) novos.novaSenha = 'A nova senha precisa ser diferente da atual';
    if (confirmacao !== novaSenha) novos.confirmacao = 'As senhas não conferem';
    setErros(novos);
    setErroGeral('');
    if (Object.keys(novos).length) return;

    setEnviando(true);
    try {
      atualizarUsuario(await authService.trocarSenha(senhaAtual, novaSenha));
      onConcluido();
    } catch (falha) {
      setEnviando(false);
      if (!(falha instanceof ApiError)) return setErroGeral('Não foi possível trocar a senha. Tente novamente.');
      if (falha.codigo === 'SENHA_ATUAL_INCORRETA') return setErros({ senhaAtual: falha.message });
      const campos = errosDeCampo(falha.detalhes);
      if (campos.length) setErros(Object.fromEntries(campos.map(({ campo, mensagem }) => [campo, mensagem])));
      else setErroGeral(falha.message);
    }
  };

  return (
    <form onSubmit={enviar} noValidate className="space-y-4">
      <div>
        <label htmlFor="senhaAtual" className={labelClass}>{rotuloSenhaAtual}</label>
        <input id="senhaAtual" type="password" autoComplete="current-password" value={senhaAtual}
          onChange={(e) => setSenhaAtual(e.target.value)} className={inputClass} />
        <ErroCampo mensagem={erros.senhaAtual} />
      </div>
      <div>
        <label htmlFor="novaSenha" className={labelClass}>Nova senha</label>
        <input id="novaSenha" type="password" autoComplete="new-password" placeholder="mínimo 8 caracteres" value={novaSenha}
          onChange={(e) => setNovaSenha(e.target.value)} className={inputClass} />
        <ErroCampo mensagem={erros.novaSenha} />
      </div>
      <div>
        <label htmlFor="confirmacao" className={labelClass}>Repita a nova senha</label>
        <input id="confirmacao" type="password" autoComplete="new-password" value={confirmacao}
          onChange={(e) => setConfirmacao(e.target.value)} className={inputClass} />
        <ErroCampo mensagem={erros.confirmacao} />
      </div>

      <ErroFormulario mensagem={erroGeral} />

      <div className="flex justify-end gap-3 pt-2">
        {onCancelar && (
          <button type="button" onClick={onCancelar} disabled={enviando}
            className="px-4 py-2 bg-[#08100A] border border-[#1A2E20] rounded-lg text-sm text-gray-300 hover:bg-[#122216] cursor-pointer font-mono">
            Cancelar
          </button>
        )}
        <button type="submit" disabled={enviando}
          className="flex items-center gap-2 px-4 py-2 bg-[#4CAF50] hover:bg-[#43A047] text-white rounded-lg text-sm font-medium cursor-pointer disabled:opacity-70">
          {enviando && <Loader2 size={16} className="animate-spin" />}
          {textoConfirmar}
        </button>
      </div>
    </form>
  );
}
