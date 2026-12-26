# Mapa do processo de desenvolvimento

> Leia primeiro numa sessão nova. Rascunho, fora do commit até ser validado.

## Objetivo

Mapear os ciclos de desenvolvimento do projeto e classificar cada etapa como:
**workflow** (agente local, segue passos), **exportável** (chatbot web, sem repo) ou **rule** (invariante).

## Fluxos que existem hoje (levantado em 26/12/2026)

| Fluxo | Onde está | Situação |
| --- | --- | --- |
| Definir o contrato de uma tela | `.agents/workflows/define-screen-contract.md` | candidato; 1 execução (perfil do parcelamento, 12/12, estrutura antiga) |
| Construir a UI de uma tela | só o rascunho abaixo, "Etapa de frontend" | executado 1 vez (perfil do parcelamento, estrutura antiga); atritos em `pilot/installment-profile.frontend-atritos.md`, ainda não incorporados |
| Conectar o mock ao backend | `.agents/workflows/connect-mock-to-backend.md` | o caminho que parte do mock na factory nunca foi executado |
| Migrar um módulo (8 etapas, com checkpoint no mapa) | `.agents/backlog/refactor/plan.md` e `module-migration.prompt.md` | usado na migração dos módulos; encerrado em 22/12, histórico |
| Redesenhar `operations` (fases A a F) | `.agents/backlog/operations/plan.md` | em andamento |
| Registrar decisão, bug e item de `operations` | `.agents/backlog/decisions.md`, `bugs.md`, `operations/inbox.md` | em uso |
| Verificar o que foi feito | checklist do `AGENTS.md`; `npm run verify`, `check:db`, `check:seed`, `test:integration` | em uso; `check:rules` funciona em catraca |

**Feito à mão, sem fluxo escrito:** idealização e design (entrada, showcase e decisões em `pilot/`), componente comum (lista de ciclos, `pilot/cycle-list.brief.md` e `cycle-list.refactor.md`), conferência das telas no app.

**Nunca feito como fluxo:** entidade nova, lacuna de domínio, bug → regra.

## Ciclo de tela, com o que existe

```text
idealização/design (à mão) → contrato ─┬→ frontend (rascunho)
                                       └→ connect-backend
```

- **Idealização e design:** no piloto, a entrada foi escrita à mão, o chatbot web fez o design e as correções voltaram num arquivo de decisões.
- **Contrato:** entrega tipos e mock na `factory.ts` da feature.
- **Frontend:** consome a factory e não sabe que está falando com um mock.
- **Connect:** troca o mock pelo use case real, com checkpoint entre análise e execução.
- O perfil do parcelamento é a única tela que passou por contrato e frontend. A lista real de parcelas entrou em 21/12, dentro da migração, e não pelo connect.
- `build-mock-screen.md` e a ficha de `.agents/handoff/` nunca foram executados e foram removidos: misturavam contrato e frontend.

## O que está desatualizado nos fluxos

- `define-screen-contract.md` manda conferir carregando e erro em `app/(private)/playground/`, apagado na migração.
- O rascunho de frontend abaixo é anterior à estrutura `domain/` + `features/`.

## Etapa de contrato (consolidada em 12/12)

A definição fica em `.agents/workflows/define-screen-contract.md`, e só lá. Situação: candidato, com uma execução aprovada.

**Execuções:**

| # | Caso | Tipo | Situação |
| --- | --- | --- | --- |
| 1 | Perfil do parcelamento: lista de parcelas | lista ao longo do tempo; referência: ciclos da recorrência | aprovada em 12/12 |

Arquivar parcelamento ficou fora desta iteração.

## Etapa de frontend (rascunho de 12/12, falta executar)

- **Categoria:** workflow (precisa do repo).
- **Pergunta que responde:** como a tela decidida no design aparece no app, com os dados do contrato?
- **Entradas:**
  1. **Design:** o showcase e o arquivo de decisões. Se divergirem, vale o arquivo.
  2. **Contrato:** os métodos da factory, reais ou mock. A tela não sabe qual é qual.
  3. **Tipo da tela** (perfil, lista, formulário): diz com quais telas comparar.

**Passos:**

1. **Separar decisão de padrão.** Com número no showcase é decisão desta tela. Sem número segue o padrão, mesmo que a imagem mostre diferente.
2. **Achar o padrão.** Comparar as telas do mesmo tipo: o que se repete em todas é padrão. O visual vem delas; a implementação vem das regras `DIR-FE`, porque a tela irmã pode ter violação antiga.
3. **Conferir se tudo existe.** Cada número precisa de um dado ou ação na factory e de um componente. Faltou dado: volta ao contrato. Faltou componente comum: parar, porque ele é feito antes, em ciclo próprio.
4. **Checkpoint (antes de qualquer código).** Apresentar só: de onde foi copiado, o que fica diferente, o que muda fora da tela e as dúvidas que nenhuma entrada responde. **Você decide.**
5. **Executar.** Rota, view desktop, view mobile, hooks e ações.
6. **Conferir no app.** Abrir a tela em desktop e mobile, comparar número por número com o showcase e passar pelos estados que os dados permitem.

- **Saída:** a tela funcionando com os métodos da factory.
- **Não faz:** mudar contrato ou mock, ligar ao backend, criar componente comum, corrigir violação antiga de outra tela.
- **Pronta quando:** `typecheck`, testes, `check:rules` e lint dos arquivos tocados passam, e todo número do showcase foi conferido no app.

## Histórico do connect (levantado em 08/12)

- **Até 28/11, sem workflow:** o mock ficava espalhado pela UI. Havia fallback `MOCK_*` na página ou na action, `mocked: true` no retorno e toast de "simulação" no hook. Conectar exigia reescrever a action, o hook e a página, e o tipo de retorno mudava (ex.: `updatedEntriesCount` só apareceu no backend e obrigou a reescrever o toast).
- **v1 (escrita a partir de `e57a797`, sem commit):** tirada de execução real. Fazia engenharia reversa do mock e reescrevia a action, o hook e a rota.
- **v2 (`e09146c`, 02/12, mesmo dia do build-mock):** passa a ler a ficha e "não reescreve a UI". O caminho antigo virou a seção "Tela legada". **O caminho com ficha nunca foi executado** (`.agents/handoff/` não existe).
- **v3 (09/12):** remove `.agents/handoff/` e `build-mock-screen.md`; lê o contrato direto de `infra/factories/` + `models/` (funciona mesmo antes de a UI existir); separa explicitamente **Análise → Decisão (checkpoint obrigatório) → Execução**, tratando simplificações do mock (ordenação, cálculo derivado etc.) no checkpoint. Ainda não executado.

## Decidido

- O processo é construído **de trás para frente**: cada etapa é definida pela entrada que a etapa seguinte exige. Só se define o antecessor imediato do que já está pronto.
- Um workflow só é validado quando uma 2ª execução real passa por ele sem precisar de ajuste.
- Separar análise, decisão e execução.
- Arquivo como fronteira entre etapas.
- O ciclo de tela é o mesmo na 1ª e na 15ª tela de um domínio. Modelar uma entidade nova é outro ciclo, que vem antes.
- **O entregável do contrato é o mock na factory**, e não um documento. O frontend e o backend partem dele.
- **Casos de borda:** o contrato descobre e codifica, você decide, e o que altera a tela volta ao design.
- Uma descoberta tardia volta à etapa de origem.
- O contrato vem antes do frontend.
- `connect-backend` tem checkpoint obrigatório entre análise e execução: apresenta o plano e aguarda aprovação mesmo quando não há ambiguidades.
- Simplificações do mock que o backend precisa garantir (ordenação, cálculo derivado etc.) são levantadas e decididas no checkpoint de análise/decisão do `connect-backend` (propostas pelo agente ou pelo usuário), sem documento paralelo de handoff.
- Da tentativa anterior (`process-design/`, na lixeira) fica só o que está nesta lista.

## Achados do piloto

- **Entrada do design (08/12):** a entrada deve trazer só o que é específico da tela. Os estados padrão (carregando, erro, não encontrado, arquivado) já vêm das `DIR-UX`. O que ficou difícil de decidir à mão é trabalho da etapa de design, que ainda não existe, ou depende de padrões de UI não consolidados (ex.: variações da lista de ciclos).
- **Decisões já tomadas em telas irmãs (08/12):** o estado "quitado" já estava resolvido na listagem de parcelamentos (situações, rótulos, "Quitado" no vencimento). Na 15ª tela de um domínio, boa parte do design já existe nas telas irmãs. Levantar isso é trabalho do agente local na idealização ("mapear o que é padrão").

- **Contradições entre piloto e regras (09/12):** a entrada do design divergia do `domain.md` em dois pontos (quando a parcela de cartão é "paga" e se arquivar parcelamento é reversível). Resolvidos no `DIR-DOM-022` e na nova `DIR-DOM-041`. Lição: antes de rodar o contrato, conferir a entrada do design contra as `DIR-DOM` citadas. Candidato a passo da futura etapa de design.

- **Showcase como saída do design (12/12, 1 execução):** imagens com marcadores numerados e um arquivo de decisões. Com número é decisão da tela; sem número segue o padrão, que o frontend busca nas telas do mesmo tipo e nas regras. O prompt do design precisa levar os limites dos dados (ex.: até 120 parcelas) e os nomes e cores das situações. Correção pequena vai no arquivo de decisões, que vale sobre a imagem.

## Em aberto

- Padrões de UI (componentes e anatomia de tela) não têm fonte consolidada. `DIR-UX` cobre comportamento e `DIR-FE` cobre implementação, mas nada cobre a parte visual. A etapa de frontend depende disso.
- Fronteira repo × chatbot web, e quem entrega o quê para quem (fica para quando chegarmos à idealização).
- Outros ciclos: entidade nova, lacuna de domínio, bug → regra, quitação de legado, componente global.

## Próximo passo

Nenhum fluxo novo por enquanto: este arquivo só registra o que existe. O próximo é decisão do usuário.
