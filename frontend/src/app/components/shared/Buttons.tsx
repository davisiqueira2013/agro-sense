import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { icone?: ReactNode };

/** Botão verde de ação principal (ex.: "Novo Talhão"). */
export function PrimaryButton({ icone, children, className = '', ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`flex items-center gap-2 px-4 py-2 bg-primario hover:bg-primario-forte text-sobre-cor rounded-lg text-sm font-medium transition-colors cursor-pointer shadow disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
      {...props}
    >
      {icone}
      {children}
    </button>
  );
}

/** Botão escuro de ação secundária (ex.: "Filtrar", "Exportar PDF"). */
export function SecondaryButton({ icone, children, className = '', ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`flex items-center gap-2 px-4 py-2 bg-superficie border border-borda rounded-lg text-sm text-gray-300 hover:bg-realce transition-colors cursor-pointer font-mono ${className}`}
      {...props}
    >
      {icone}
      {children}
    </button>
  );
}
