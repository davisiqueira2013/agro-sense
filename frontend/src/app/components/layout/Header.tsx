import { useEffect, useRef, useState } from 'react';
import { Bell, KeyRound, LogOut, Menu } from 'lucide-react';
import type { TabId } from '../../types';
import { Avatar } from '../shared/Avatar';

type HeaderProps = {
  abaAtual: TabId;
  usuario: { nome: string; email: string; cargo: string; perfil: string; fazenda: string };
  /** Quantidade de alertas climáticos ativos (bolinha vermelha no sino). */
  alertasAtivos: number;
  /** Abre a tela de Alertas Climáticos. */
  onVerAlertas: () => void;
  onSair: () => void;
  onAlterarSenha: () => void;
  /** Abre o menu lateral no celular/tablet. */
  onAbrirMenu: () => void;
};

export function Header({ abaAtual, usuario, alertasAtivos, onVerAlertas, onSair, onAlterarSenha, onAbrirMenu }: HeaderProps) {
  const [perfilAberto, setPerfilAberto] = useState(false);
  const areaPerfil = useRef<HTMLDivElement>(null);

  // Fecha o painel de perfil ao clicar fora dele ou apertar Esc.
  useEffect(() => {
    if (!perfilAberto) return;
    const aoClicar = (e: MouseEvent) => {
      if (areaPerfil.current && !areaPerfil.current.contains(e.target as Node)) setPerfilAberto(false);
    };
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPerfilAberto(false);
    };
    document.addEventListener('mousedown', aoClicar);
    document.addEventListener('keydown', aoTeclar);
    return () => {
      document.removeEventListener('mousedown', aoClicar);
      document.removeEventListener('keydown', aoTeclar);
    };
  }, [perfilAberto]);

  const rotuloSino = alertasAtivos > 0 ? `Notificações: ${alertasAtivos} alerta(s) climático(s) ativo(s)` : 'Notificações: nenhum alerta ativo';

  return (
    <header className="h-16 border-b border-[#1A2E20] flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 bg-[#08100A]/80 backdrop-blur sticky top-0 z-20">
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onAbrirMenu}
          aria-label="Abrir menu"
          aria-controls="menu-principal"
          className="-ml-2 p-2 text-gray-300 hover:text-white hover:bg-[#122216] rounded-lg cursor-pointer lg:hidden"
        >
          <Menu size={22} />
        </button>
        <div className="text-sm font-mono text-[#5C8065] truncate">
          <span className="hidden sm:inline">Módulo ativo: </span>
          <span className="text-white font-bold">{abaAtual}</span>
        </div>
      </div>
      <div className="flex items-center gap-4 sm:gap-6 shrink-0">
        <button
          type="button"
          onClick={onVerAlertas}
          aria-label={rotuloSino}
          title={rotuloSino}
          className="text-gray-400 hover:text-white transition-colors relative cursor-pointer"
        >
          <Bell size={20} />
          {alertasAtivos > 0 && <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full" />}
        </button>

        <div className="relative" ref={areaPerfil}>
          <button
            type="button"
            onClick={() => setPerfilAberto((aberto) => !aberto)}
            aria-label="Meu perfil"
            aria-haspopup="dialog"
            aria-expanded={perfilAberto}
            className="rounded-full cursor-pointer hover:ring-2 hover:ring-[#1A3320]"
          >
            <Avatar nome={usuario.nome} />
          </button>

          {perfilAberto && (
            <div
              role="dialog"
              aria-label="Meu perfil"
              className="absolute right-0 mt-2 w-72 bg-[#0C170F] border border-[#1A2E20] rounded-xl shadow-xl p-4 z-30"
            >
              <div className="flex items-center gap-3 pb-3 border-b border-[#1A2E20]">
                <Avatar nome={usuario.nome} />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white truncate">{usuario.nome}</p>
                  <p className="text-xs text-[#5C8065] font-mono truncate">{usuario.email}</p>
                </div>
              </div>
              <dl className="py-3 space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-[#5C8065] font-mono text-xs">Cargo</dt>
                  <dd className="text-gray-200 text-right">{usuario.cargo}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[#5C8065] font-mono text-xs">Perfil de acesso</dt>
                  <dd className="text-gray-200 text-right">{usuario.perfil}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-[#5C8065] font-mono text-xs">Fazenda</dt>
                  <dd className="text-gray-200 text-right">{usuario.fazenda}</dd>
                </div>
              </dl>
              <button
                type="button"
                onClick={() => {
                  setPerfilAberto(false);
                  onAlterarSenha();
                }}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 mb-2 rounded-lg border border-[#1A2E20] text-gray-300 hover:text-white hover:bg-[#122216] text-sm cursor-pointer"
              >
                <KeyRound size={14} /> Alterar senha
              </button>
              <button
                type="button"
                onClick={() => {
                  setPerfilAberto(false);
                  onSair();
                }}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[#1A2E20] text-gray-300 hover:text-white hover:bg-[#122216] text-sm cursor-pointer"
              >
                <LogOut size={14} /> Sair
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
