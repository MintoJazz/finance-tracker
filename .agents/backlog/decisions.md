# Decisões Arquiteturais

Registro das decisões de arquitetura e modelagem. Decisões pendentes listam opções e recomendação; decisões tomadas registram a escolha e o impacto nas regras.

### [DEC-001] Fronteira entre módulos em `ui/` (`DIR-FE-020`)

- **Status:** decidida (12/2026)
- **Responsável:** eu
- **Pergunta:** como um módulo de domínio reutiliza componentes, hooks ou utilitários de `ui/` de outro módulo?
- **Opções consideradas:**
  1. Fachada pública por módulo (`modules/<m>/ui/index.ts`), proibindo imports profundos.
  2. Apenas composição em `app/**/page.tsx`, proibindo qualquer import entre `ui/` de módulos.
- **Decisão:** opção 1, fachada pública.
- **Formato:**
  - Cada módulo que fornece UI a outros expõe `modules/<m>/ui/index.ts`, exportando apenas componentes, hooks e tipos públicos.
  - Consumidores importam de `@/modules/<m>/ui`, nunca de `@/modules/<m>/ui/<subpasta>/...`.
  - Utilitários sem vocabulário de domínio são promovidos para `components/`, `hooks/` ou `lib/`.
- **Por quê:** a opção 2 exigiria reescrever boa parte das views de `recurrences`, `installments` e `cards`. A fachada mantém o reuso e torna explícito o que cada módulo publica.
- **Impacto:** `DIR-FE-020` deixa de estar pendente de decisão; a verificação passa a ser lint (`no-restricted-imports`) com allowlist do legado.
