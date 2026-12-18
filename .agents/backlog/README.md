# Backlog

O trabalho pendente do projeto é, principalmente, a refatoração para a estrutura nova (`domain/` + `features/`). Ela é o trilho principal deste backlog: a dívida legada que antes ficava em inventários por regra agora está distribuída pelos módulos, porque migrar um módulo significa deixá-lo conforme.

## Arquivos

- **`refactor/plan.md`**: estratégia, fases, pipeline de 8 etapas, ordem dos módulos, regras de convivência e retrospectiva do piloto. Comece por aqui.
- **`refactor/tracker.md`**: estado de cada módulo por etapa.
- **`refactor/phase-0.md`**: checklist da fundação (regras, bugs, primitivas, capacidades transversais, ferramentas, seed, legado global).
- **`refactor/modules/<módulo>.md`**: destino previsto, checklist da pipeline, dívida legada a fechar e notas de cada módulo.
- **`refactor/seed-restructure.prompt.md`**: prompt para reestruturar o seed no padrão `DIR-SEED` (item da fase 0).
- **`operations/`**: trilha de redesenho de `operations`, fora da pipeline (`DEC-023`). Premissa, regras de congelamento, plano, arquitetura atual, perguntas de desenho, cenários-guia e a inbox de tudo o que toca `operations`. Comece pelo `README.md` de lá.
- **`decisions.md`**: decisões de arquitetura e modelagem, com opções, escolha e impacto nas regras.
- **`bugs.md`**: bugs e vulnerabilidades. Os que bloqueiam a refatoração também aparecem na fase 0.

As regras ficam em `.agents/rules/` (índice em `.agents/rules/README.md`), e o mapa de como cada uma é verificada em `.agents/rules/verification.md`.

## Catraca

O legado listado nos arquivos de módulo é temporário. Ao fechar um item, marque-o no arquivo do módulo e remova a entrada correspondente das allowlists (`scripts/check-rules/allowlist.json` ou `prisma/invariants/allowlist.json`). As allowlists só encolhem: código novo com violação falha, e entrada que não ocorre mais também falha.
