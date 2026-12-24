import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { BotaoTema } from '../app/components/shared/BotaoTema';
import { TemaProvider } from './TemaContext';

describe('Tema da interface', () => {
  it('CTI-29 abre no tema claro, alterna para o escuro e lembra a escolha', async () => {
    const { unmount } = render(<TemaProvider><BotaoTema /></TemaProvider>);
    expect(document.documentElement.dataset.tema).toBe('claro');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Usar tema escuro' }));
    expect(document.documentElement.dataset.tema).toBe('escuro');

    unmount();
    render(<TemaProvider><BotaoTema /></TemaProvider>);
    expect(screen.getByRole('button', { name: 'Usar tema claro' })).toBeInTheDocument();
  });
});
