# Backlog Técnico e Arquitetural

Esta pasta separa do conjunto de regras (`.agents/rules/`) tudo o que é trabalho pendente, dívida técnica legada, bugs e decisões em aberto.

### Estrutura dos arquivos

- **`bugs.md`**: vulnerabilidades de segurança e falhas críticas que devem ser tratadas antes de qualquer refatoração.
- **`decisions.md`**: decisões arquiteturais e de modelagem (pendentes e tomadas), com opções, recomendação e responsável (`eu`).
- **`tooling.md`**: regras de lint/grep/scripts em catraca por diretriz, pendências de cobertura de testes, verificações de framework (Next.js 16) e notas de auditoria removidas das regras.
- **`legacy-backend.md`**: inventário completo de violações legadas às diretrizes de `.agents/rules/architecture.md` (`DIR-ARQ-*`), agrupado por regra e módulo.
- **`legacy-frontend.md`**: inventário completo de violações legadas às diretrizes de `.agents/rules/frontend.md` (`DIR-FE-*`), agrupado por regra e módulo.

### Sobre o legado em catraca

Os inventários em `legacy-backend.md` e `legacy-frontend.md` correspondem a regras sob regime de **código novo obrigatório, legado em catraca** — ou seja, esse legado é **temporário**. À medida que os módulos são tocados ou refatorados, os itens devem ser removidos dos arquivos `legacy-*.md` e das allowlists de lint/CI até zerar cada seção.
