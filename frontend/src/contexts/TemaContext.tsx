import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Tema = 'claro' | 'escuro';

const CHAVE_TEMA = 'agrosense:tema';

/** O tema claro é o padrão: lê melhor no projetor e ao ar livre. A escolha fica guardada no aparelho. */
function temaInicial(): Tema {
  try {
    return localStorage.getItem(CHAVE_TEMA) === 'escuro' ? 'escuro' : 'claro';
  } catch {
    return 'claro';
  }
}

type TemaContextValor = { tema: Tema; alternarTema: () => void };

const TemaContext = createContext<TemaContextValor>({ tema: 'claro', alternarTema: () => undefined });

export function TemaProvider({ children }: { children: ReactNode }) {
  const [tema, setTema] = useState<Tema>(temaInicial);

  // As cores de cada tema estão em styles/globals.css, no seletor [data-tema].
  useEffect(() => {
    document.documentElement.dataset.tema = tema;
    try {
      localStorage.setItem(CHAVE_TEMA, tema);
    } catch {
      /* sem armazenamento: a escolha vale até recarregar a página */
    }
  }, [tema]);

  return (
    <TemaContext.Provider value={{ tema, alternarTema: () => setTema((t) => (t === 'claro' ? 'escuro' : 'claro')) }}>
      {children}
    </TemaContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useTema = () => useContext(TemaContext);
