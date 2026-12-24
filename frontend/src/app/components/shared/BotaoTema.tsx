import { Moon, Sun } from 'lucide-react';
import { useTema } from '../../../contexts/TemaContext';

/** Alterna entre o tema claro (padrão) e o escuro. */
export function BotaoTema() {
  const { tema, alternarTema } = useTema();
  const rotulo = tema === 'claro' ? 'Usar tema escuro' : 'Usar tema claro';
  return (
    <button type="button" onClick={alternarTema} aria-label={rotulo} title={rotulo}
      className="text-gray-400 hover:text-titulo transition-colors cursor-pointer">
      {tema === 'claro' ? <Moon size={20} /> : <Sun size={20} />}
    </button>
  );
}
