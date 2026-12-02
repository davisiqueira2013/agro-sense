# Como contribuir

Fluxo de trabalho adotado no Agro Sense a partir do Ciclo 3.

## 1. Uma branch por assunto

```bash
git checkout main && git pull
git checkout -b feat/nome-curto      # ou fix/, test/, chore/, docs/, ci/
```

Prefixos: `feat/` (funcionalidade), `fix/` (correção), `test/` (testes), `chore/` (limpeza, dependências), `docs/` (documentação), `ci/` (automação).

## 2. Commits pequenos e frequentes

- Um commit por passo lógico, com mensagem no imperativo explicando **o quê e por quê** (ex.: `Limita tentativas de login com falha`).
- Evite acumular dias de trabalho em um único commit.

## 3. Pull request pequeno

- Abra o PR assim que a mudança estiver pronta; o modelo de PR (`.github/pull_request_template.md`) traz o checklist.
- Mire em menos de ~400 linhas alteradas. Se passar disso, divida em PRs encadeados.
- O **CI** (`.github/workflows/ci.yml`) roda sozinho: testes da API contra PostgreSQL, lint, checagem de tipos, testes e build do frontend.

## 4. Revisão

- Todo PR passa por revisão de outra pessoa antes do merge (colega de equipe ou orientador). Em último caso, revise o próprio diff no dia seguinte, com o checklist do PR.
- Comentários são respondidos no próprio PR; ajustes viram novos commits na mesma branch.

## 5. Merge

- Só com o CI verde e o PR aprovado.
- A branch `main` é protegida: não aceita push direto nem merge com CI falhando.

## Rodando as verificações localmente

```bash
npm test                      # testes da API (precisa do banco: npm run db:up)
npm --prefix frontend test    # testes da interface
npm run lint                  # lint do frontend
npm run build                 # build completo
```
