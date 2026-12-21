# Base para discussão: regra de baixa entre contextos (`DEC-024`, ponto b)

**Nada aqui está decidido.** É o ponto de partida para quando o trabalho com baixa de ciclos começar. O que já é regra aparece só com o ID. Escrito em 18/12/2026.

## O que já está decidido

| Tema | Onde |
| --- | --- |
| Etapas da cobrança: abrir, aceitar, pagar, confirmar recebimento; o devedor pode repassar | `DIR-DOM-030`, `DIR-DB-044` |
| Contas de um nó de cobrança e o papel do `parentId` (incluindo o repasse) | `DIR-DB-043` |
| A compra original não muda | `DIR-DOM-029`, `DIR-DB-032` |
| `AUTO` é vínculo, nunca pagamento; nunca pela passagem do tempo | `DIR-DB-051` |
| Efeito no orçamento só quando o credor recebe | `DIR-DOM-031`, `DIR-DB-047` |
| O destino é declarado numa tabela satélite de `Agreement`, com versões | `DIR-DB-050` |

`DIR-DOM-030`, `DIR-DOM-031`, `DIR-DB-043`, `DIR-DB-044` e `DIR-DB-047` ainda estão **pendentes de confirmação**.

## O que existe no código

- Cobranças só no seed (`prisma/seed/factories/claim.factory.ts`). Nenhuma escrita em produção e nenhum `modules/claims`.
- Na abertura, o seed dá um contrato pontual (`ONCE`) às duas contas. Ou seja, `RECEIVABLE` e `PAYABLE` de cobrança podem ser donos de uma regra de baixa.
- `operations` recebe um `contextId` só, e `runWithSpaceAccess` checa um espaço só.

## O que a tabela `SettlementRule` já suporta

- Dono (`agreementId`) e destino (`destinationBalanceId`) **no mesmo contexto**, vigiado por `check:db`.
- Modo `AUTO` ou `MANUAL`, com versões por `effectiveFrom`.
- **Um destino por vez** em cada obrigação. Um destino atende quantas obrigações quiser.

## Fluxos de exemplo

Sinais como na `DIR-DB-044`.

### Reembolso: Ana cobra R$ 150 de Diego

| Etapa | Contexto de Ana (credora) | Contexto de Diego (devedor) |
| --- | --- | --- |
| Abrir (`CLAIM_OPENING`, uma `Entry`) | a receber +150 | a pagar −150 |
| Aceitar | — | só `parentId` do a pagar |
| Pagar (`CLAIM_PAYMENT`) | — | carteira −150, a pagar +150 |
| Receber (`CLAIM_RECEIPT`) | a receber −150, carteira +150 (mais as pernas de categoria, `DIR-DB-047`) | — |

- **`MANUAL`:** "Receber" é uma ação da Ana, depois.
- **`AUTO`:** "Receber" é gravado na mesma transação de "Pagar", cada lado com a própria `Entry`. Para isso o sistema precisa saber **em qual carteira da Ana** o dinheiro entra.

### Repasse: Bruno cobra Ana, que repassa para Carla (R$ 300)

```
Bruno: a receber (pai: categoria)
Ana:   a pagar para Bruno (pai: categoria)
       a receber de Carla (pai: o a pagar para Bruno)
Carla: a pagar para Ana (pai: categoria, depois do aceite)
```

Com `AUTO` no par Ana–Carla, o pagamento da Carla grava o recebimento da Ana. O pagamento da Ana a Bruno **não** é gravado sozinho: `AUTO` nunca grava o pagamento de um devedor.

## Perguntas em aberto

### 1. Onde mora a regra

| Opção | Como fica | Custo |
| --- | --- | --- |
| Contexto do credor | Regra na conta a receber, com destino numa carteira dele | Nada muda na tabela. O devedor não sabe que o recebimento é automático |
| Os dois, com aceite | O credor propõe, o devedor aceita (como o `parentId` nulo até o aceite) | Precisa de estado de aceite e de regra para recusa e desistência |

### 2. Qual conta é o dono e qual é o destino

A `DIR-DB-050` cita "a conta a receber de um repasse ou de um reembolso" como **destino**. Mas o `AUTO` entre contextos precisa saber a **carteira** em que o credor recebe.

| Opção | Dono → destino | Consequência |
| --- | --- | --- |
| Dono é a conta a receber | a receber → carteira | Responde onde o dinheiro entra. A frase da `DIR-DB-050` precisa ser ajustada |
| Dono é a obrigação repassada | obrigação → a receber | Responde para quem vai o repasse, mas não onde o dinheiro entra |
| Os dois | duas regras encadeadas | Cobre tudo, com mais uma leitura para resolver |

### 3. Mais de um destino na mesma obrigação

Uma assinatura paga no cartão **e** repassada, ou dividida entre três pessoas.

- Se cada repasse for uma conta a receber com contrato próprio, a tabela atual atende.
- Se a regra tiver de ficar na própria assinatura, a unicidade precisa incluir o papel ou o destino, e o rateio pede a parte de cada um (valor ou percentual).

### 4. Casos de borda do `AUTO`

- Quem liga e desliga, e a partir de quando vale.
- Estorno do `CLAIM_PAYMENT`: o `CLAIM_RECEIPT` automático é estornado junto?
- Pagamento parcial: recebimento parcial na mesma proporção?
- Carteira de destino arquivada no momento do pagamento (`DIR-DB-011`): recusar o pagamento ou cair para `MANUAL`?
- Repasse em cascata: a equalização de categorias (`DIR-DB-047`) continua correta com recebimentos fora de ordem?

### 5. Escrita em dois espaços

É do redesenho de `operations` (`Q-05`, `Q-06`, `Q-13` em [`../operations/questions.md`](../operations/questions.md), item `OPS-006`): espaço por nó, checagem de acesso por espaço e uma transação para os dois lados.

## Quando implementar

- **Seed:** reembolso `MANUAL` e `AUTO`; repasse em cascata com `AUTO` só no elo do fim.
- **Testes:** pagamento com `AUTO` grava as duas `Entry`, cada uma no próprio contexto; `MANUAL` grava só a do devedor; falha em um lado desfaz os dois; estorno.
- **Antes:** confirmar as regras de cobrança pendentes e rever a limitação da `vw_entry_category` citada na `DIR-DB-047`.
