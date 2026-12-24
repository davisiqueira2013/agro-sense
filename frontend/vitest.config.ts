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
      // npm run test:cobertura. Ficam fora da conta: tipos, ponto de entrada e os componentes do shadcn/ui.
      coverage: {
        provider: 'v8',
        include: ['src/**/*.{ts,tsx}'],
        exclude: ['src/test/**', 'src/**/*.test.{ts,tsx}', 'src/main.tsx', 'src/app/types.ts', 'src/vite-env.d.ts', 'src/app/components/ui/**'],
        reporter: ['text', 'json-summary'],
        thresholds: { lines: 75 },
      },
    },
  }),
);
