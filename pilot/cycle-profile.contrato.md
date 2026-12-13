# Perfil de um ciclo: decisão e rascunho de contrato

> Levantado em 11/12. Entrada para a lista de ciclos (`pilot/cycle-list.refactor.md`) e para o contrato pausado do perfil do parcelamento (`pilot/installment-profile.contrato.md`).
> Segue o padrão do extrato de `movements`: contrato semântico, uma projeção por contexto no backend, componente sem `scope`.

## Decisão

Existe **um único perfil de ciclo** no produto, para quatro casos:

1. Fatura do cartão de crédito.
2. Ciclo de uma conta a pagar/receber (ex.: conta de luz).
3. Parcela de um parcelamento no cartão (ex.: fogão em 10x no cartão). **Mostra o próprio ciclo**, não redireciona para a fatura.
4. Parcela de um parcelamento mês a mês (boleto/carnê).

Base no domínio: os quatro são o mesmo objeto, a janela de um ciclo de contrato mais os lançamentos cuja competência cai nela (`DIR-DOM-019`, `DIR-DOM-020`). Têm as mesmas datas (`DIR-DOM-015`, `016`), os mesmos quatro valores (`DIR-DOM-036`) e a mesma situação calculada (`DIR-DOM-037`). No código, o motor já é um só (`CycleWindowEngine` + `aggregateCycles`).

## Anatomia (igual nos quatro)

- **Cabeçalho:** nome do ciclo, período, vencimento, situação.
- **Navegação:** ciclo anterior e próximo.
- **Resumo de valores.**
- **Ciclo relacionado** (quando houver).
- **Extrato do ciclo:** o extrato canônico de `movements` (`StatementList` / `StatementTable`).
- **Ações do ciclo.**

O que muda entre os casos é a ênfase: na fatura o extrato é o centro; nos demais o resumo é o centro e o extrato tem uma ou duas linhas. Mesma tela, volumes diferentes.

## O que varia por contexto

| | Fatura do cartão | Conta a pagar/receber | Parcela no cartão | Parcela mês a mês |
| --- | --- | --- | --- | --- |
| Nome do ciclo | "Fatura de dezembro" | "Dezembro/2026" | "Parcela 3 de 10" | "Parcela 3 de 10" |
| Valor principal | total da fatura (soma das compras) | valor esperado (contrato + reajustes) | valor da parcela | valor da parcela |
| Pago | sim | sim | **não se aplica** | sim |
| Transferido | não se aplica | não se aplica | sim (para a fatura) | não se aplica |
| Situações possíveis | todas menos Transferido | todas menos Transferido | Projetada, Transferida, Paga, Atrasada | como a conta a pagar |
| Ciclo relacionado | — | — | a fatura em que caiu (navegável) | — |
| Extrato | muitos lançamentos | poucos | 1 ou 2 (abertura e transferência) | poucos |
| Ações | pagar fatura | registrar pagamento | nenhuma de pagamento (`DIR-DOM-022`); talvez "Ver fatura" | registrar pagamento |

## Rascunho do contrato (`cycles/models`)

Semântico, não visual: nada de cor, ícone, rota ou prefixo. Texto e tom da situação vêm de um mapa fixo na UI, porque a regra da situação é única (`DIR-DOM-037`).

```ts
CycleProfile = {
  // Identidade e datas (civis, "YYYY-MM-DD", DIR-ARQ-002)
  from, to,
  closingDate: string | null,
  dueDate: string | null,

  title: string,              // nome do ciclo no vocabulário do contexto
  status: CycleStatus,        // já resolvida pelo contexto (ver "Ponto do domínio")

  amounts: {
    mainLabel: string,        // "Total da fatura", "Valor esperado", "Valor da parcela"
    main: number,
    paid: number | null,      // null = pagamento por ciclo não se aplica
    transferred: number | null, // null = transferência não se aplica
    remaining: number,
  },

  related: {                  // ciclo de outra conta que decide algo deste
    account: MovementCounterpartAccount,   // ex.: "CREDIT"
    id: number,
    name: string,
    from: string, to: string,
    navigable: boolean,
  } | null,

  navigation: { previous: CycleRange | null, next: CycleRange | null },

  actions: CycleProfileAction[],  // ids semânticos ("pay-invoice", "register-payment", "view-related");
                                  // a UI mapeia rótulo e ícone; quem consome decide o handler
}
```

O extrato do ciclo não entra neste contrato: vem do `MovementStatement` do contexto, com o período do ciclo como filtro.

### Diferenças para o `CycleDetail` atual (`cycles/models/cycle-detail.schema.ts`)

- `source.kind: "CARD" | "CONTRACT"` é uma chave de contexto: sai. O que ela decidia passa a vir projetado (`title`, `amounts.mainLabel`, `paid`/`transferred` nulos, `actions`).
- `amounts.paid` e `amounts.transferred` passam a aceitar `null` (não se aplica), em vez de `0`.
- `hasReceipt` sai (`DIR-DOM-038`: sem comprovante em lançamento).
- `prev`/`next` viram `navigation`.
- Entram `related` e `actions`.

## Backend por contexto (mesmo padrão do extrato)

- Um use case por contexto (`GetInvoiceProfileUseCase`, `GetRecurrenceCycleProfileUseCase`, `GetInstallmentCycleProfileUseCase`), cada um com a própria porta.
- A aplicação decide **qual** ciclo (regras, janela, vizinhos); a infra busca e projeta com o mapper do contexto, que monta o `CycleProfile` inteiro.
- O extrato de cada ciclo usa `movements`: a fatura já tem (`GetCardStatementUseCase`); conta a pagar/receber e parcelamento precisam do próprio mapper e da própria busca de extrato (arquivos novos, nada existente muda).

## Ponto do domínio (resolvido em 12/12)

A situação da **parcela no cartão** não sai do motor de ciclos sozinha:

- Pela ordem da `DIR-DOM-037`, o ciclo da parcela, isolado, é **Transferido** (algo transferido, restante zero, pago < total).
- A `DIR-DOM-022` manda mostrar **Paga** quando a fatura em que ela caiu estiver quitada, e (pelo brief da lista) **Atrasada** quando essa fatura venceu em aberto.

Isso depende de outro ciclo, o da fatura. A projeção do parcelamento no cartão precisa consultar a situação da fatura relacionada para decidir entre Transferida, Paga e Atrasada. É regra do contexto e cabe no mapper dele, mas a `DIR-DOM-037` precisa registrar essa exceção, ou as duas regras se contradizem. É o mesmo ponto do B4 em `pilot/installment-profile.contrato.md`.

**Resolvido em 12/12:** não é exceção da parcela nem cabe no mapper dela. É regra geral da `DIR-DOM-037`: todo ciclo com dívida transferida acompanha o ciclo de destino (Pago, Atrasado ou Transferido). Aplicada em `CycleAggregationPrismaFetcher`, com `CycleTransferStatusPolicy`.

## Ordem sugerida

1. **Agora:** tirar o `scope` da tela atual da fatura (`cycles/ui/views/cycle-statement`): os rótulos do resumo passam a vir de quem usa a tela; sai o parâmetro morto da `getCycleDetailAction`; `MovementEntryScope` deixa de ser usado e pode ser apagado.
2. **Lista de ciclos** (`pilot/cycle-list.refactor.md`): independente deste perfil; leva até ele.
3. **Perfil canônico:** nasce junto com o segundo consumidor (perfil da parcela ou da conta a pagar), usando a fatura como referência. Aí a fatura migra para o `CycleProfile`.

## Decisões em aberto

| # | Decisão | Proposta |
| --- | --- | --- |
| P1 | Situação do ciclo transferido | resolvido em 12/12 (regra geral na `DIR-DOM-037`) |
| P2 | Textos das situações (um mapa só) | hoje divergem: "Em atraso / Pendente / Parcial" (lista da recorrência) × "Vencida / Fechada / Parcialmente paga" (resumo da fatura e seletor de fatura). Escolher um, provisório até a etapa de design |
| P3 | Ações da parcela no cartão | só "Ver fatura" ou nenhuma |
| P4 | Ciclo relacionado na fatura | a fatura poderia listar as parcelas que recebeu; hoje elas aparecem só como lançamentos no extrato. Fica fora por ora |

## Fora de escopo

- Visual (etapa de design).
- Ações novas de pagamento (pagamento de obrigações está desabilitado no produto).
- Comprovantes (`DIR-DOM-038`).
