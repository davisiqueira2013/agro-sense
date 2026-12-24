import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/dialog';

type Props = { nome: string; senha: string | null; onFechar: () => void };

/** Mostra uma única vez a senha temporária gerada pelo administrador. */
export function SenhaTemporariaDialog({ nome, senha, onFechar }: Props) {
  const [copiada, setCopiada] = useState(false);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(senha ?? '');
      setCopiada(true);
    } catch {
      /* sem permissão de área de transferência: o administrador copia manualmente */
    }
  };

  return (
    <Dialog open={!!senha} onOpenChange={(abrir) => { if (!abrir) { setCopiada(false); onFechar(); } }}>
      <DialogContent className="bg-superficie border-borda text-gray-200 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-titulo text-xl">Senha temporária de {nome}</DialogTitle>
          <DialogDescription className="text-suave font-mono text-xs">
            Passe esta senha para {nome.split(' ')[0]} pessoalmente ou por mensagem. Ela aparece só agora. No próximo acesso, o sistema pede uma senha nova.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-2">
          <code data-testid="senha-temporaria" className="flex-1 bg-fundo border border-borda rounded-lg p-3 text-lg text-green-400 tracking-widest text-center select-all">
            {senha}
          </code>
          <button type="button" onClick={copiar} aria-label="Copiar senha"
            className="p-3 border border-borda rounded-lg text-gray-300 hover:text-titulo hover:bg-realce cursor-pointer">
            {copiada ? <Check size={18} className="text-green-500" /> : <Copy size={18} />}
          </button>
        </div>
        <div className="flex justify-end">
          <button type="button" onClick={() => { setCopiada(false); onFechar(); }}
            className="px-4 py-2 bg-primario hover:bg-primario-forte text-sobre-cor rounded-lg text-sm font-medium cursor-pointer">
            Pronto
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
