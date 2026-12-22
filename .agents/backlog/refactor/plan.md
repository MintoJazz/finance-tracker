# Plano da refatoração (histórico)

> Migração concluída em 22/12/2026. Este arquivo ficou como registro; o trabalho ativo está em [`../operations/`](../operations/README.md).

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
- **Preparação para `operations`** (`DEC-023`):
  - nenhuma mudança em `modules/operations/**` além de ajuste mecânico (troca de import, ligação na factory legada); o que tocar `operations` além disso está registrado em `../operations/inbox.md`;
  - a escrita do domínio pode rodar dentro de uma transação aberta por outro (`bind*Repository(tx)`);
  - peças de escolha e de formulário que o dono já usa ficam em `domain/*/ui`, só com props;
  - regras puras que uma operação vai precisar (em qual fatura cai uma data, como ratear um valor) ficam em `domain/*/core`, e não presas a uma tela.

Para módulos fornecedores (`cycles`, `movements`), o grosso do trabalho é a etapa 3: os use cases de leitura viram parte das features de tela que os usam, ou features de capacidade (`DIR-APP-006`).

## Ordem dos módulos

| Ordem | Módulo | Motivo |
| --- | --- | --- |
| 1 | `wallets` | Piloto: simples e já analisado. Depois dele, **retrospectiva e ajuste das regras antes de seguir**. |
| 2 | `cycles` | Fornecedor: `movements` depende dele; o servidor depende só de `space`. |
| 3 | `movements` | Fornecedor de leitura (extratos) usado por `wallets`, cartões e ciclos. |
| 4 | `cards` | Concluído. |
| 5 | `agreements` | Fornecedor de `recurrences` e `installments`; `cards` ainda depende dele. Ordem de 5 a 11 definida pelo grafo de imports (abaixo). |
| — | [regra de baixa](settlement-rule.md) | Tarefa de modelagem fora da pipeline (`DEC-024`): depois de `agreements`, antes de `categories`. |
| 6 | `categories` | Fornecedor de `recurrences` e `installments`. |
| 7 | `recurrences` | Depende de `agreements` e `categories`. |
| 8 | `installments` | Depende de `agreements`, `categories` e `recurrences`. |
| 9 | `storage` | Precisa vir antes de `auth`. |
| 10 | `space` | O legado inteiro depende dele para acesso. |
| 11 | `auth` | O legado inteiro depende dele para sessão. |
| 12 | `operations` | **Fora da pipeline:** trilha de redesenho própria em `../operations/` (`DEC-023`). Por último: escreve no ledger, é o mais transversal e precisa de desenho antes de migrar. |

### Grafo de imports e ordem de 4 a 11

Levantado em 18/12/2026, com a ordem aprovada no mesmo dia: um import por declaração (`import`, `export from`, `import()`), com `import type`, sem specs e mocks. **Servidor** é o import feito por `models/`, `application/` ou `infra/`; **UI** é o feito por `ui/`, o que inclui as actions (e por isso o `SessionHandler` delas).

| Módulo | Usa | Servidor (só tipo) | UI |
| --- | --- | ---: | ---: |
| `agreements` | `auth` | 2 (2) | 0 |
| `agreements` | `space` | 6 (4) | 0 |
| `auth` | `space` | 8 (1) | 1 |
| `auth` | `storage` | 7 (0) | 1 |
| `categories` | `auth` | 10 (10) | 12 |
| `categories` | `space` | 14 (12) | 0 |
| `installments` | `agreements` | 2 (0) | 1 |
| `installments` | `auth` | 10 (10) | 9 |
| `installments` | `categories` | 13 (2) | 0 |
| `installments` | `operations` | 0 | 3 |
| `installments` | `recurrences` | 1 (1) | 5 |
| `installments` | `space` | 13 (8) | 0 |
| `operations` | `agreements` | 1 (0) | 0 |
| `operations` | `auth` | 4 (4) | 2 |
| `operations` | `categories` | 9 (5) | 5 |
| `operations` | `space` | 8 (5) | 0 |
| `recurrences` | `agreements` | 4 (1) | 13 |
| `recurrences` | `auth` | 9 (9) | 11 |
| `recurrences` | `categories` | 15 (4) | 6 |
| `recurrences` | `operations` | 0 | 1 |
| `recurrences` | `space` | 13 (6) | 0 |
| `space` | `auth` | 2 (2) | 1 |
| `storage` | `auth` | 0 | 2 |
| `storage` | `space` | 3 (0) | 0 |

`cards` já migrou e não tem pasta em `modules/`. Restam arestas do código novo dele para o legado: 20 imports de `agreements` (8 em factories, 12 em hooks, schemas e views) e 1 de `operations/ui` (`features/card-profile/commands/profile.ts`).

| Ordem | Módulo | Usa no servidor (fora `space` e `auth`) | Motivo da posição |
| --- | --- | --- | --- |
| 4 | `cards` | concluído | — |
| 5 | `agreements` | nada | Fornecedor de `recurrences` e `installments`; tira do código de `cards` as 20 arestas para o legado. |
| 6 | `categories` | nada | Fornecedor de `recurrences` e `installments`. |
| 7 | `recurrences` | `agreements`, `categories` | — |
| 8 | `installments` | `agreements`, `categories`, `recurrences` | Usa um tipo e peças do wizard de `recurrences`. |
| 9 | `storage` | nada | Só `auth` depende dele; precisa vir antes de `auth`. |
| 10 | `space` | nada | Usa de `auth` só o tipo da sessão. |
| 11 | `auth` | `storage` (e `space`) | Usa `space` e `storage` no servidor. |

- **Exceção ao critério:** todos usam `space` e `auth`, que ficam no fim por decisão; as arestas para eles continuam na allowlist até lá.
- **Ciclo `space` × `auth`:** resolvido por `space` primeiro, porque a volta é só de tipo (`auth/models/session.schema`). Na etapa 3 de `space`, esse tipo precisa sair de `modules/auth`.
- **`operations` não trava a ordem:** ninguém o usa no servidor. Há, porém, 4 imports de UI do `entity-picker` dele em `recurrences` e `installments`; a etapa 1 de `recurrences` precisa decidir o destino da peça, respeitando o congelamento (`DEC-023`).

`space` (acesso ao espaço, em `domain/space`) e `auth` (leitura de sessão) têm uma parte adiantada na fase 0.

## Convivência entre antigo e novo (histórico)

Durante a migração, o código novo e o legado conviveram sob a catraca de arestas da `DIR-ARQ-023`. A migração terminou em 22/12/2026 (ver `tracker.md` e `closing.md`): só `modules/operations` continua em `modules/`, fora da pipeline e congelado até o redesenho (`DEC-023`). A regra vigente é a `DIR-ARQ-023` ("Fronteira com o legado"), que vale só para `operations`; a trilha ativa é `../operations/`.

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
