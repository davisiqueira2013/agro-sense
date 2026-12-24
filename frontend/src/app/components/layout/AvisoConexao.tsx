import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { CloudOff, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { diarioService } from '../../../services/diarioService';
import { contarPendentes, enviarFila, lerSituacao, marcarSemConexao, ouvirSituacao } from '../../../services/offline';

/** Aviso no topo: falta de conexão, idade dos dados mostrados e registros aguardando envio. */
export function AvisoConexao({ usuarioId, onEnviado }: { usuarioId: number; onEnviado: () => void }) {
  const { semConexao, copiaDe, pendentes } = useSyncExternalStore(ouvirSituacao, lerSituacao);

  const sincronizar = useCallback(async () => {
    const { enviados, recusados } = await enviarFila(usuarioId, diarioService.criarNaApi);
    if (enviados) toast.success(`${enviados} registro(s) do diário enviado(s)`);
    if (enviados || recusados) onEnviado();
    if (recusados) toast.error(`${recusados} registro(s) recusado(s) pelo servidor. Veja o motivo no Diário de Campo.`);
  }, [usuarioId, onEnviado]);

  // Tenta enviar ao abrir o sistema, quando a internet volta e a cada 30 s enquanto houver pendência.
  useEffect(() => {
    contarPendentes(usuarioId);
    sincronizar();
    window.addEventListener('online', sincronizar);
    window.addEventListener('offline', marcarSemConexao);
    return () => {
      window.removeEventListener('online', sincronizar);
      window.removeEventListener('offline', marcarSemConexao);
    };
  }, [usuarioId, sincronizar]);

  useEffect(() => {
    if (!pendentes) return;
    const relogio = setInterval(sincronizar, 30_000);
    return () => clearInterval(relogio);
  }, [pendentes, sincronizar]);

  if (!semConexao && !pendentes) return null;

  const hora = copiaDe && new Date(copiaDe).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  return (
    <div role="status" className="flex items-center gap-3 px-4 sm:px-6 lg:px-8 py-2 border-b border-yellow-900/60 bg-yellow-950/30 text-sm text-yellow-500">
      <CloudOff size={16} className="shrink-0" />
      <span className="flex-1 min-w-0">
        {semConexao && (hora ? `Sem conexão. Mostrando os dados salvos em ${hora}. ` : 'Sem conexão. ')}
        {pendentes > 0 && `${pendentes} registro(s) do diário aguardando envio.`}
      </span>
      {pendentes > 0 && (
        <button type="button" onClick={sincronizar} className="shrink-0 flex items-center gap-1 underline underline-offset-4 cursor-pointer">
          <RefreshCw size={14} /> Enviar agora
        </button>
      )}
    </div>
  );
}
