# Plano da trilha de `operations`

O critério de todas as fases são as propriedades de `properties.md`. O desenho está em `design.md` (`DEC-030`, `DEC-031`).

## A. Recolhimento: concluído

A migração dos outros módulos terminou em 22/12/2026. Os itens recebidos estão em `inbox.md`; os que o desenho absorveu estão marcados.

## B. Entendimento

- [x] Completar `architecture.md`: quem importa `@/modules/operations` (telas que abrem a operação, `operationHref`, ações globais), todas as rotas de entrada, a lista completa de passos, intenções, tipos de nó e handlers, e o que cada leitura de opções consulta.
- [x] Specs de caracterização do comportamento atual: interpretador (passos ativos, ofertas, ativação automática), compilador (plano por combinação de intenções) e execução (o que é gravado em cada combinação). Eles protegem o redesenho.
- [x] **Levantamento das portas dos donos (`DEC-031`):** para `wallets`, `cards`, `cycles`, `movements`, `categories`, `agreements`, `installments` e `recurrences`, conferir se existem (1) schema em `models` para o que uma operação grava ou escolhe, (2) regra no `core`, (3) porta única de escrita utilizável numa transação aberta por outro e (4) blocks em `domain/*/ui` para as escolhas e formulários. O resultado é uma tabela do que falta em cada dono, para a primeira etapa e para a segunda (parcelar, criar recorrência, pagar ciclos). Resultado em `owners.md`.
- [x] Conferir se a experiência atual de criar categoria no assistente cabe no bloco de classificação de `domain/categories/ui`. Resultado em `design.md` (cabe, com quatro faltas e cinco diferenças a aprovar).

## C. Desenho: aprovado

- [x] Estrutura, contratos e caminho de uma operação (`DEC-030`, `design.md`).
- [x] Intenções compõem os donos; porta única de escrita; spec de paridade (`DEC-031`).
- [x] Perguntas respondidas (`questions.md`).
- [x] Passos base na anfitriã, registro de handlers na anfitriã, subcategoria obrigatória e quatro correções de comportamento (`DEC-032`).
- [ ] Pontos que restam em `design.md` (nomes, formato da classificação no rascunho, contrato de passos no desktop): decididos na prova.
- [ ] Regras: domínio do topo (`DIR-ARQ-018`), feature de extensão e ponto de composição em `app/` (`DIR-FE-028`, anatomia em `frontend/structure.md`), checagens no `check:rules`.

## D. Prova

- [ ] Numa branch separada, uma rota de protótipo com a anfitriã mínima e a extensão da fatura, sem tocar no `operations` atual. Serve para ver o desenho funcionando e medir o tamanho real das peças.
- [ ] Ajustar `design.md` e as `DEC` com o que a prova mostrar, antes de migrar.

## E. Migração (primeira etapa)

- [ ] Preencher as lacunas dos donos apontadas no levantamento da fase B (só as da primeira etapa).
- [ ] Pipeline adaptada ao desenho: o mapa da etapa 1 sai de `design.md`, não do inventário.
- [ ] Apagar `modules/operations/`, limpar as allowlists e fechar a dívida legada de `../refactor/modules/operations.md`.

## F. Validação

- [ ] Validação completa (`npm run verify`, `test:integration`, `check:db`, `check:seed`) e o comportamento atual conferido à mão em desktop e mobile.
- [ ] Conferir as propriedades de `properties.md` uma a uma.

## Segunda etapa (depois)

Intenções que compõem `installments`, `recurrences` e `cycles` (parcelar, criar recorrência, pagar ciclos), seguindo a `DEC-031`, a partir das lacunas levantadas na fase B.
