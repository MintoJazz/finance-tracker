# Backlog

A migração para a estrutura nova (`domain/` + `features/`) terminou em 22/12/2026. O trabalho ativo é o redesenho de `operations`, o único módulo que sobrou em `modules/` (`DEC-023`). `refactor/` ficou como histórico da migração.

## Arquivos

- **`operations/`** (trilha ativa): redesenho de `operations`, fora da pipeline (`DEC-023`). Premissa, regras de congelamento, plano, arquitetura atual, perguntas de desenho, cenários-guia e a inbox de tudo o que toca `operations`. Comece pelo `README.md` de lá.
- **`refactor/`** (histórico): registro da migração.
  - **`refactor/plan.md`**: estratégia, fases, pipeline de 8 etapas, ordem dos módulos, regras de convivência e retrospectiva do piloto. Comece por aqui.
  - **`refactor/tracker.md`**: estado de cada módulo por etapa.
  - **`refactor/phase-0.md`**: checklist da fundação (regras, bugs, primitivas, capacidades transversais, ferramentas, seed, legado global).
  - **`refactor/modules/<módulo>.md`**: destino previsto, checklist da pipeline, dívida legada a fechar e notas de cada módulo.
  - **`refactor/closing.md`**: inventário e ajuste de regras, allowlist e documentos ao fim da migração.
  - **`refactor/seed-restructure.prompt.md`**: prompt para reestruturar o seed no padrão `DIR-SEED` (item da fase 0).
- **`decisions.md`**: decisões de arquitetura e modelagem, com opções, escolha e impacto nas regras.
- **`bugs.md`**: bugs e vulnerabilidades. Os que bloqueiam a refatoração também aparecem na fase 0.

As regras ficam em `.agents/rules/` (índice em `.agents/rules/README.md`), e o mapa de como cada uma é verificada em `.agents/rules/verification.md`.

## Catraca

O legado que resta (`modules/operations` e três pendências fora dele) está na allowlist, com o motivo em cada `reason`. Ao fechar um item, marque-o em `refactor/modules/operations.md` (se for dele) e remova a entrada correspondente das allowlists (`scripts/check-rules/allowlist.json` ou `prisma/invariants/allowlist.json`). As allowlists só encolhem: código novo com violação falha, e entrada que não ocorre mais também falha.
