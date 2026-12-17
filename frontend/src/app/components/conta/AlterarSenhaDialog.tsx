import { toast } from 'sonner';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/dialog';
import { TrocarSenhaForm } from './TrocarSenhaForm';

type Props = { aberto: boolean; onFechar: () => void };

/** "Alterar senha" do painel de perfil. */
export function AlterarSenhaDialog({ aberto, onFechar }: Props) {
  return (
    <Dialog open={aberto} onOpenChange={(abrir) => !abrir && onFechar()}>
      <DialogContent className="bg-[#0C170F] border-[#1A2E20] text-gray-200 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-white text-xl">Alterar senha</DialogTitle>
          <DialogDescription className="text-[#5C8065] font-mono text-xs">
            Confirme a senha atual e escolha uma nova, com no mínimo 8 caracteres.
          </DialogDescription>
        </DialogHeader>
        {aberto && (
          <TrocarSenhaForm
            onCancelar={onFechar}
            onConcluido={() => {
              toast.success('Senha alterada');
              onFechar();
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
