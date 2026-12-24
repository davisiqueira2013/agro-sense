import { createRoot } from "react-dom/client";
import { Toaster } from "sonner";
import App from "./app/App.tsx";
import { AuthProvider } from "./contexts/AuthContext.tsx";
import { TemaProvider, useTema } from "./contexts/TemaContext.tsx";
import "./styles/globals.css";

/** Notificações de sucesso/erro das ações (toast), nas cores do tema escolhido. */
// eslint-disable-next-line react-refresh/only-export-components
function Notificacoes() {
  const { tema } = useTema();
  return <Toaster theme={tema === "claro" ? "light" : "dark"} richColors position="top-right" closeButton />;
}

// Guarda os arquivos do site no aparelho, para abrir sem internet (só na versão publicada).
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => undefined));
}

createRoot(document.getElementById("root")!).render(
  <TemaProvider>
    <AuthProvider>
      <App />
      <Notificacoes />
    </AuthProvider>
  </TemaProvider>,
);
