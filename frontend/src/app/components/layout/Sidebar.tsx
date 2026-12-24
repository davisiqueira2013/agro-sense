import { Leaf, LogOut, X } from 'lucide-react';
import type { MenuItem } from '../../navigation';
import type { TabId } from '../../types';
import { Avatar } from '../shared/Avatar';

type SidebarProps = {
  abaAtual: TabId;
  /** Itens visíveis para o perfil do usuário logado. */
  itens: MenuItem[];
  onTrocarAba: (aba: TabId) => void;
  usuario: { nome: string; perfil: string; fazenda: string };
  /** Contadores exibidos ao lado de itens do menu (ex.: alertas ativos). */
  badges?: Partial<Record<TabId, number>>;
  onSair: () => void;
  /** Celular/tablet: menu aberto sobre a tela. No computador o menu fica sempre visível. */
  aberto: boolean;
  onFechar: () => void;
};

export function Sidebar({ abaAtual, itens, onTrocarAba, usuario, badges = {}, onSair, aberto, onFechar }: SidebarProps) {
  return (
    <>
    {/* Fundo escurecido atrás do menu aberto no celular; tocar fora fecha o menu. */}
    <div
      aria-hidden="true"
      onClick={onFechar}
      className={`fixed inset-0 bg-black/60 z-30 lg:hidden transition-opacity ${aberto ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
    />
    <aside
      id="menu-principal"
      className={`w-72 lg:w-64 bg-menu border-r border-borda flex flex-col h-dvh fixed left-0 top-0 z-40 transition-transform duration-200 lg:translate-x-0 ${
        aberto ? 'translate-x-0' : '-translate-x-full'
      }`}
    >
      <div className="flex items-center gap-3 p-6 border-b border-borda">
        <div className="p-2 border border-borda rounded-lg bg-superficie">
          <Leaf className="w-5 h-5 text-green-500" />
        </div>
        <div>
          <h2 className="text-titulo font-bold text-base leading-tight font-mono">Agro Sense</h2>
          <p className="text-suave text-xs font-mono">{usuario.fazenda}</p>
        </div>
        <button
          type="button"
          onClick={onFechar}
          aria-label="Fechar menu"
          className="ml-auto p-2 text-gray-400 hover:text-titulo hover:bg-realce rounded-lg cursor-pointer lg:hidden"
        >
          <X size={20} />
        </button>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {itens.map((item) => {
          const ativo = abaAtual === item.id;
          const badge = badges[item.id];
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onTrocarAba(item.id);
                onFechar();
              }}
              aria-current={ativo ? 'page' : undefined}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-lg border transition-colors cursor-pointer ${
                ativo
                  ? 'bg-realce border-borda-forte text-green-400 font-medium'
                  : 'border-transparent text-gray-400 hover:bg-realce/40 hover:text-gray-200'
              }`}
            >
              <div className="flex items-center gap-3">
                {item.icon}
                <span className="text-sm">{item.id}</span>
              </div>
              {!!badge && (
                <span className="bg-red-500 text-sobre-cor text-[10px] font-bold px-2 py-0.5 rounded-full font-mono">{badge}</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-borda flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Avatar nome={usuario.nome} />
          <div>
            <p className="text-sm font-medium text-titulo leading-tight">{usuario.nome}</p>
            <p className="text-xs text-suave font-mono">{usuario.perfil}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onSair}
          title="Sair"
          aria-label="Sair"
          className="p-2 text-gray-500 hover:text-titulo hover:bg-realce rounded-lg transition-colors cursor-pointer"
        >
          <LogOut size={16} />
        </button>
      </div>
    </aside>
    </>
  );
}
