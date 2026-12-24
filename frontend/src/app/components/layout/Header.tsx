import { useEffect, useRef, useState } from 'react';
import { Bell, KeyRound, LogOut, Menu } from 'lucide-react';
import { iniciais } from '../../lib/tones';
import type { TabId } from '../../types';
import { Avatar } from '../shared/Avatar';
import { BotaoTema } from '../shared/BotaoTema';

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
    <header className="h-16 border-b border-borda flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 bg-fundo/80 backdrop-blur sticky top-0 z-20">
      <div className="flex items-center gap-2 min-w-0">
        <button
          type="button"
          onClick={onAbrirMenu}
          aria-label="Abrir menu"
          aria-controls="menu-principal"
          className="-ml-2 p-2 text-gray-300 hover:text-titulo hover:bg-realce rounded-lg cursor-pointer lg:hidden"
        >
          <Menu size={22} />
        </button>
        <div className="text-sm font-mono text-suave truncate">
          <span className="hidden sm:inline">Módulo ativo: </span>
          <span className="text-titulo font-bold">{abaAtual}</span>
        </div>
      </div>
      <div className="flex items-center gap-4 sm:gap-6 shrink-0">
        <BotaoTema />
        <button
          type="button"
          onClick={onVerAlertas}
          aria-label={rotuloSino}
          title={rotuloSino}
          className="text-gray-400 hover:text-titulo transition-colors relative cursor-pointer"
        >
          <Bell size={20} />
          {alertasAtivos > 0 && <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full" />}
        </button>

        <div className="relative" ref={areaPerfil}>
          <button
            type="button"
            onClick={() => setPerfilAberto((aberto) => !aberto)}
            aria-label={`${iniciais(usuario.nome)}: meu perfil`}
            aria-haspopup="dialog"
            aria-expanded={perfilAberto}
            className="rounded-full cursor-pointer hover:ring-2 hover:ring-borda-forte"
          >
            <Avatar nome={usuario.nome} />
          </button>

          {perfilAberto && (
            <div
              role="dialog"
              aria-label="Meu perfil"
              className="absolute right-0 mt-2 w-72 bg-superficie border border-borda rounded-xl shadow-xl p-4 z-30"
            >
              <div className="flex items-center gap-3 pb-3 border-b border-borda">
                <Avatar nome={usuario.nome} />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-titulo truncate">{usuario.nome}</p>
                  <p className="text-xs text-suave font-mono truncate">{usuario.email}</p>
                </div>
              </div>
              <dl className="py-3 space-y-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-suave font-mono text-xs">Cargo</dt>
                  <dd className="text-gray-200 text-right">{usuario.cargo}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-suave font-mono text-xs">Perfil de acesso</dt>
                  <dd className="text-gray-200 text-right">{usuario.perfil}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-suave font-mono text-xs">Fazenda</dt>
                  <dd className="text-gray-200 text-right">{usuario.fazenda}</dd>
                </div>
              </dl>
              <button
                type="button"
                onClick={() => {
                  setPerfilAberto(false);
                  onAlterarSenha();
                }}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 mb-2 rounded-lg border border-borda text-gray-300 hover:text-titulo hover:bg-realce text-sm cursor-pointer"
              >
                <KeyRound size={14} /> Alterar senha
              </button>
              <button
                type="button"
                onClick={() => {
                  setPerfilAberto(false);
                  onSair();
                }}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-borda text-gray-300 hover:text-titulo hover:bg-realce text-sm cursor-pointer"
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
