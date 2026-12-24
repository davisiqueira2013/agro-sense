import { useCallback, useEffect, useState } from 'react';
import { Leaf, Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { alertasService } from '../services/alertasService';
import { AvisoConexao } from './components/layout/AvisoConexao';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { NOME_FAZENDA } from '../config';
import { menuDoPerfil, nomeDoPerfil } from './navigation';
import { AlertasPage } from './pages/AlertasPage';
import { AtividadesPage } from './pages/AtividadesPage';
import { DashboardPage } from './pages/DashboardPage';
import { DiarioCampoPage } from './pages/DiarioCampoPage';
import { EstoquePage } from './pages/EstoquePage';
import { LoginPage } from './pages/LoginPage';
import { TrocarSenhaPage } from './pages/TrocarSenhaPage';
import { AlterarSenhaDialog } from './components/conta/AlterarSenhaDialog';
import { RelatoriosPage } from './pages/RelatoriosPage';
import { TalhoesPage } from './pages/TalhoesPage';
import { UsuariosPage } from './pages/UsuariosPage';
import type { TabId } from './types';

export default function App() {
  const { usuario, carregando, logout } = useAuth();
  const [abaAtual, setAbaAtual] = useState<TabId>('Dashboard');
  const [alertasAtivos, setAlertasAtivos] = useState(0);
  const [menuAberto, setMenuAberto] = useState(false);
  // Muda quando registros guardados no aparelho são enviados, para a tela aberta buscar os dados de novo.
  const [envios, setEnvios] = useState(0);
  const aoEnviarFila = useCallback(() => setEnvios((n) => n + 1), []);
  const [alterarSenhaAberto, setAlterarSenhaAberto] = useState(false);

  // Contador de alertas ativos no menu e no sino (GET /api/alertas).
  const atualizarContador = useCallback(() => {
    alertasService.listar('ativos').then((lista) => setAlertasAtivos(lista.length)).catch(() => undefined);
  }, []);

  // Atualiza ao entrar e a cada troca de tela.
  useEffect(() => {
    if (usuario) atualizarContador();
  }, [usuario, abaAtual, atualizarContador]);

  // Conferindo o token salvo com a API (GET /api/auth/me).
  if (carregando) {
    return (
      <div className="min-h-screen bg-fundo flex flex-col items-center justify-center gap-4 text-suave font-mono text-sm">
        <Leaf className="w-8 h-8 text-green-500" />
        <span className="flex items-center gap-2">
          <Loader2 size={16} className="animate-spin" /> Carregando...
        </span>
      </div>
    );
  }

  if (!usuario) return <LoginPage />;
  // Entrou com senha temporária (redefinida pelo administrador): cria a própria senha antes de seguir.
  if (usuario.trocarSenha) return <TrocarSenhaPage />;

  // RN02 — o menu mostra só o que o perfil pode acessar.
  const itens = menuDoPerfil(usuario.perfil);
  const aba = itens.some((item) => item.id === abaAtual) ? abaAtual : 'Dashboard';

  const sair = () => {
    logout();
    setAbaAtual('Dashboard');
  };

  const paginas: Record<TabId, JSX.Element> = {
    Dashboard: <DashboardPage onVerAlertas={() => setAbaAtual('Alertas Climáticos')} onVerAtividades={() => setAbaAtual('Atividades')} />,
    Talhões: <TalhoesPage />,
    Atividades: <AtividadesPage />,
    'Diário de Campo': <DiarioCampoPage />,
    Estoque: <EstoquePage />,
    'Alertas Climáticos': <AlertasPage onAlteracao={atualizarContador} />,
    'Relatórios PDF': <RelatoriosPage />,
    Usuários: <UsuariosPage />,
  };

  return (
    <div className="flex min-h-screen bg-fundo text-gray-200">
      <Sidebar
        abaAtual={aba}
        itens={itens}
        onTrocarAba={setAbaAtual}
        usuario={{ nome: usuario.nome, perfil: nomeDoPerfil[usuario.perfil], fazenda: NOME_FAZENDA }}
        badges={{ 'Alertas Climáticos': alertasAtivos }}
        onSair={sair}
        aberto={menuAberto}
        onFechar={() => setMenuAberto(false)}
      />
      <main className="flex-1 min-w-0 lg:ml-64 min-h-screen bg-fundo text-gray-200">
        <Header
          abaAtual={aba}
          usuario={{
            nome: usuario.nome,
            email: usuario.email,
            cargo: usuario.cargo,
            perfil: nomeDoPerfil[usuario.perfil],
            fazenda: NOME_FAZENDA,
          }}
          alertasAtivos={alertasAtivos}
          onVerAlertas={() => setAbaAtual('Alertas Climáticos')}
          onSair={sair}
          onAlterarSenha={() => setAlterarSenhaAberto(true)}
          onAbrirMenu={() => setMenuAberto(true)}
        />
        <AvisoConexao usuarioId={usuario.id} onEnviado={aoEnviarFila} />
        <div key={envios} className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">{paginas[aba]}</div>
      </main>
      <AlterarSenhaDialog aberto={alterarSenhaAberto} onFechar={() => setAlterarSenhaAberto(false)} />
    </div>
  );
}
