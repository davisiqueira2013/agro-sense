import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../ui/alert-dialog';

type Props = {
  aberto: boolean;
  titulo: string;
  descricao: string;
  onCancelar: () => void;
  /** Texto do botão de confirmação (padrão: "Excluir"). */
  textoConfirmar?: string;
  /** Executa a exclusão; se lançar erro, o diálogo continua aberto. */
  onConfirmar: () => Promise<void>;
};

/** Pede confirmação antes de excluir um registro. */
export function ConfirmarExclusao({ aberto, titulo, descricao, onCancelar, onConfirmar, textoConfirmar = 'Excluir' }: Props) {
  const [excluindo, setExcluindo] = useState(false);

  const confirmar = async () => {
    setExcluindo(true);
    try {
      await onConfirmar();
    } finally {
      setExcluindo(false);
    }
  };

  return (
    <AlertDialog open={aberto} onOpenChange={(abrir) => !abrir && !excluindo && onCancelar()}>
      <AlertDialogContent className="bg-superficie border-borda text-gray-200">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-titulo">{titulo}</AlertDialogTitle>
          <AlertDialogDescription className="text-suave font-mono text-sm">{descricao}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            disabled={excluindo}
            className="bg-fundo border-borda text-gray-300 hover:bg-realce hover:text-titulo cursor-pointer font-mono"
          >
            Cancelar
          </AlertDialogCancel>
          <button
            type="button"
            onClick={confirmar}
            disabled={excluindo}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-sobre-cor rounded-md text-sm font-medium cursor-pointer disabled:opacity-70"
          >
            {excluindo && <Loader2 size={16} className="animate-spin" />}
            {textoConfirmar}
          </button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
