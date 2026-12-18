# Plano da trilha de `operations`

Seis fases. As fases A e B podem correr em paralelo com a migração dos outros módulos. A fase C só começa quando os domínios que as intenções tocam estiverem migrados ou com contrato estável.

## A. Recolhimento (agora, até o fim dos outros módulos)

- Toda necessidade que toca `operations` vira item em `inbox.md` (regras de congelamento no `README.md`).
- Cada migração de módulo aplica a "Preparação para `operations`" do checkpoint (`../refactor/plan.md`): escrita do domínio utilizável dentro de uma transação aberta por outro (`bind*Repository(tx)`), peças de escolha e de formulário em `domain/*/ui` só com props (quando o dono já as usa), regras puras em `domain/*/core`.
- Ajustes mecânicos em `modules/operations/**` registrados no arquivo do módulo que os causou.

## B. Entendimento

- [ ] Completar `architecture.md` com o que falta: quem importa `@/modules/operations` (telas que abrem a operação, `operationHref`, ações globais), todas as rotas de entrada, a lista completa de passos, intenções, tipos de nó e handlers, e o que cada leitura de opções consulta.
- [ ] Specs de caracterização do comportamento atual: interpretador (passos ativos, ofertas, ativação automática), compilador (plano por combinação de intenções), execução (o que é gravado por cenário). Eles protegem o redesenho.
- [ ] Escrever os cenários-guia em `scenarios.md` (dono: você). Sem eles, a fase C não começa.

## C. Desenho

- [ ] Responder cada item de `questions.md`, avaliando contra **todos** os cenários-guia. Cada resposta vira uma `DEC` em `../decisions.md`.
- [ ] Regras novas ou alteradas em `.agents/rules/` (por exemplo, o contrato de uma intenção e a anatomia da feature que hospeda o assistente), com checagens no `check:rules`.
- [ ] Processar a inbox: cada item fica absorvido por uma `DEC` ou vira tarefa da migração.

## D. Prova

- [ ] Escolher nos cenários-guia uma ou duas operações difíceis (por exemplo, a que escreve em mais de um espaço) e implementá-las ponta a ponta no desenho novo, numa rota de protótipo ou atrás do legado.
- [ ] Retrospectiva da prova: o desenho aguentou? Ajustar as `DEC` antes de migrar.

## E. Migração

- [ ] Pipeline adaptada ao desenho aprovado (o mapa da etapa 1 sai do desenho, não do inventário).
- [ ] Processar as tarefas da inbox que viraram migração.
- [ ] Apagar `modules/operations/`, limpar as allowlists e fechar a dívida legada de `../refactor/modules/operations.md`.

## F. Validação e retrospectiva

- [ ] Validação completa (`typecheck`, `check:rules`, testes, `check:db`, `check:seed`, build, lint) e todos os cenários-guia executados à mão em desktop e mobile.
- [ ] Retrospectiva no formato de `../refactor/modules/wallets.md`.
