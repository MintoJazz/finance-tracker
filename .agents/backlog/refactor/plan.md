# Plano da refatoração

O projeto sai de `modules/<m>/{models,application,infra,ui}` para `domain/<entidade>/` + `features/<feature>/` + `app/`, com use cases funcionais (`make*`), factory por feature como única porta de entrada, UI em `views → blocks → components` e seed modular. As regras do destino estão em `.agents/rules/` (comece por `README.md`); as decisões, em `../decisions.md` (`DEC-002` a `DEC-013`).

## Estratégia

**Uma fase horizontal curta, depois tudo vertical, módulo por módulo.** Cada módulo passa pela pipeline inteira e só termina quando sai do backlog. Não se faz uma etapa em todos os módulos de uma vez (por exemplo, "todos os use cases em `make*` primeiro"), porque:

- cada arquivo seria tocado duas vezes (reescrever no lugar antigo e depois mover);
- o projeto ficaria meses com todos os módulos pela metade, sem nenhum conforme;
- o desenho só seria validado depois de aplicado nos 12 módulos.

## Fase 0: fundação

Só o que todos os módulos precisam no primeiro dia. Checklist em `phase-0.md`.

## Pipeline por módulo

As 8 etapas estão em cada `modules/<módulo>.md`. Prompt para o agente executar a pipeline de um módulo: `module-migration.prompt.md` (com checkpoint de aprovação depois da etapa 1).

1. **Casos de seed** do módulo (estados de tela + fixtures do perfil `test`) e mapa de destino dos arquivos.
2. **Rede de segurança:** specs de caracterização na forma atual.
3. **Domain:** `models/`, `core/`, `infra/` com `instances.ts`.
4. **Aplicação:** `make*`, helper de acesso, `runInTransaction`, `factory.ts` por feature, specs em Vitest.
5. **Transporte:** actions e pages só pela factory.
6. **UI:** `view/` só de composição, blocks com o estado de interface das seções, components só por props, hook base com fatias por seção; peças comuns entre features no domain; modais por rota. Molde em `.agents/rules/frontend/structure.md` ("Referência: anatomia de uma feature de tela").
7. **Fechamento:** apagar `modules/<m>`, limpar allowlists, fechar a dívida legada do módulo.
8. **Validação:** `typecheck`, `lint`, `check:rules`, testes, `check:db`, `check:seed`, telas em desktop e mobile.

Um módulo está **pronto** quando as 8 etapas estão marcadas, a pasta em `modules/` não existe mais e a seção "Dívida legada a fechar" está toda marcada.

### O que revisar no checkpoint da etapa 1

O mapa é o ponto mais barato para corrigir o desenho. Antes de aprovar, confira:

- **Features:** cada uma é uma tela, uma operação com formulário, uma operação só de confirmação ou uma capacidade. Nada de feature agrupando várias telas.
- **Árvore de UI de cada tela**, no formato da anatomia de referência:
  - a `view/` lista só blocks e diálogos; se aparecer um título de seção, uma busca ou uma lista direto na view, falta um block;
  - cada block corresponde a uma seção que você reconhece na tela, e o estado de interface dela (gaveta, seleção, aba) está no block, não no hook;
  - `desktop/hook.ts` e `mobile/hook.ts` só aparecem quando há diferença de dados (paginação × rolagem infinita).
- **Comparação entre features:** peças com a mesma composição em duas features (duas listas, dois cards) estão marcadas para virar uma só no domain.
- **Dados de outro domínio:** todo dado de outro domínio tem dono e ponto de ligação na tabela, e nenhuma pasta nova em `lib/server/` carrega regra de negócio (`DIR-ARQ-024`).
- **Dúvidas:** cada uma tem uma proposta; aprove, corrija ou decida.

Para módulos fornecedores (`cycles`, `movements`), o grosso do trabalho é a etapa 3: os use cases de leitura viram parte das features de tela que os usam, ou features de capacidade (`DIR-APP-006`).

## Ordem dos módulos

| Ordem | Módulo | Motivo |
| --- | --- | --- |
| 1 | `wallets` | Piloto: simples e já analisado. Depois dele, **retrospectiva e ajuste das regras antes de seguir**. |
| 2 | `cycles` | Fornecedor: `movements` depende dele; o servidor depende só de `space`. |
| 3 | `movements` | Fornecedor de leitura (extratos) usado por `wallets`, cartões e ciclos. |
| 4 a 11 | `cards`, `categories`, `agreements`, `recurrences`, `installments`, `space`, `auth`, `storage` | Ordem a definir pelo grafo real de imports (item da fase 0). |
| 12 | `operations` | Por último: escreve no ledger e é o mais transversal. |

`space` (acesso ao espaço, em `domain/space`) e `auth` (leitura de sessão) têm uma parte adiantada na fase 0.

## Convivência entre antigo e novo

Regra completa em `DIR-ARQ-023`.

- Código legado pode depender do novo, pelas portas públicas (factory, `domain/*/models`, `domain/*/ui`).
- Código novo só depende do legado por arestas registradas na allowlist de `check:rules`. Cada aresta some quando o módulo de destino migrar, então a allowlist só encolhe.
- `modules/**` segue as regras gerais mais `.agents/rules/legacy/modules.md`.

## Retrospectiva do piloto

Ao fim de `wallets`, registrar em `modules/wallets.md`:

- quantos arquivos uma mudança típica toca, antes e depois;
- quantas vezes surgiu a dúvida "onde isso mora?" e como foi resolvida;
- regras que faltaram, sobraram ou geraram atrito;
- ajustes feitos nas regras (com o ID) antes de começar `cycles`.

## Como manter este backlog

- `tracker.md` mostra o estado de cada módulo por etapa; atualize ao concluir uma etapa.
- Ao fechar um item de dívida, marque-o no arquivo do módulo e remova a entrada da allowlist, se houver.
- Decisão nova ou mudança de decisão vai para `../decisions.md`; regra nova ou alterada vai para `.agents/rules/` (com o índice do `README.md` atualizado).
- Bugs fora da refatoração continuam em `../bugs.md`.
