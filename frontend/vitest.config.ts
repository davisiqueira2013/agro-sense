import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config';

// Testes da interface (Vitest + Testing Library) em um navegador simulado (jsdom).
// A API é simulada por src/test/apiFalsa.ts: nenhum teste precisa do backend rodando.
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      setupFiles: ['src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      css: false,
      restoreMocks: true,
    },
  }),
);
