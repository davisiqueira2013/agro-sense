import { defineConfig } from 'vitest/config';

// Testes automatizados da API (Vitest + Supertest) contra um PostgreSQL real.
// Os arquivos rodam um de cada vez porque compartilham o mesmo banco de teste.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    globalSetup: ['tests/setup/global.ts'],
    setupFiles: ['tests/setup/env.ts'],
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 60_000,
    // npm run test:cobertura. Ficam fora da conta: cliente do Prisma (gerado), server.ts (abre a porta) e a especificação OpenAPI (dados).
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/generated/**', 'src/server.ts', 'src/types/**', 'src/docs/**'],
      reporter: ['text', 'json-summary'],
      thresholds: { lines: 90, functions: 90, branches: 80 },
    },
  },
});
