import type { HTMLAttributes } from 'react';

/** Painel escuro com borda usado em todas as telas. */
export function Card({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`bg-superficie border border-borda rounded-xl shadow-lg ${className}`} {...props} />;
}
