# Brief de idealização: lista de ciclos canônica

> Entrada para a etapa de design. Levantado em 10/12 a partir do componente existente (perfil de recorrência).
> Origem: piloto do perfil do parcelamento, que travou por falta deste componente (`pilot/installment-profile.atritos.md`, atrito 21).

## O que é

Uma lista única para mostrar os **ciclos** de um compromisso: as ocorrências de uma conta recorrente ou as parcelas de um parcelamento. Hoje ela existe só no perfil de recorrência. A partir de agora ela passa a ser **a** lista de ciclos do produto, usada em todo lugar que mostra ciclos.

A lista não decide textos. Ela recebe cada ciclo já com o título, o subtítulo, a situação (texto e cor) e os valores que deve mostrar. Quem decide o texto é o contexto (recorrência, parcelamento no cartão, parcelamento mês a mês). O design define a **anatomia** e as **variações** que a lista precisa suportar.

## Como é hoje (perfil de recorrência)

### Mobile: lista

Cada linha mostra:

- **Título:** o rótulo do ciclo (ex.: "Dezembro/2026").
- **Subtítulo:** o período ("01/12/2026 a 31/12/2026").
- **Rodapé, à esquerda:** "Venc. 10/12/2026" (vermelho se atrasado) e a situação com ícone (✓ paga, ⚠ atrasada, relógio em aberto/pendente/parcial, ponto nos demais).
- **Rodapé, à direita:** o valor do ciclo. Ciclo projetado aparece riscado, e a linha fica esmaecida e em itálico.
- **Toque na linha:** abre uma gaveta de ações com o título do ciclo e o período. Ações: "Ver lançamentos" e "Liquidar / Registrar pagamento" (esta desativada no produto por ora).
- **Vazio:** "Nenhum ciclo encontrado". Com filtro ativo, mostra "Nenhum ciclo corresponde aos filtros ativos" e o botão "Limpar filtros".

### Desktop: tabela de 3 colunas

| Vigência | Ciclo | Valor previsto |
| --- | --- | --- |
| período + "Venc. dd/mm/aaaa" | rótulo + situação | valor + "Pago: R$ x" |

### Acima da lista (fora dela)

Navegador de horizonte (anterior / próximo, rótulo do horizonte, ex.: "2026") e filtro por situação (Todas, Atrasadas, Pendentes, Pagas).

### Inconsistências encontradas

- **Dois textos diferentes para a mesma situação:**

  | Situação | Lista e tabela de recorrência | Resumo de ciclo (extrato) |
  | --- | --- | --- |
  | Atrasado | "Em atraso" | "Vencida" |
  | Pendente | "Pendente" | "Fechada" |
  | Parcial | "Parcial" | "Parcialmente paga" |

- **"Transferida" e "Não lançada" não têm texto na lista.** Se aparecessem, apareceria o código interno.
- **Mobile e desktop mostram coisas diferentes.** O pago só aparece no desktop; o ícone de situação só no mobile.

## Regras de negócio que a lista precisa respeitar

- **Situação de um ciclo, nesta ordem (a primeira que se aplica vence):**
  1. Projetado: começa no futuro e nada foi registrado.
  2. Pago: pago ≥ total.
  3. Transferido: a dívida foi passada adiante (ex.: para a fatura do cartão) e não sobrou nada.
  4. Atrasado: falta pagar e o vencimento passou.
  5. Parcial: algo pago, menos que o total, vencimento ainda não passou.
  6. Pendente: nada pago, falta pagar, vencimento não passou e o período já fechou (ou já há valor lançado).
  7. Aberto: os demais (período em curso, vencimento futuro).

  Não se cria situação nova na tela.
- **Quatro valores por ciclo:** restante (o que falta), reconhecido (o que entrou como dívida), pago (reduzido com dinheiro) e transferido (reduzido passando a dívida adiante). **Pago e transferido nunca se somam nem se confundem.**
- **Parcela de parcelamento no cartão:** aparece como "Transferida" enquanto a fatura em que ela caiu está aberta, e como "Paga" quando essa fatura é quitada por inteiro. Pagamento parcial da fatura não marca nenhuma parcela como paga.
- **Parcela mês a mês:** nasce em aberto e é paga pela carteira, como um ciclo de recorrência.
- **Datas** sempre no mesmo formato, sem mudar de dia por fuso.

## Contextos que a lista precisa atender

| | Recorrência (conta a pagar/receber) | Parcelamento mês a mês | Parcelamento no cartão |
| --- | --- | --- | --- |
| Título | mês/ano do ciclo | ex.: "Parcela 3 de 10" | ex.: "Parcela 3 de 10" |
| Subtítulo | período | mês da parcela | fatura em que caiu + mes da parcela |
| Situações possíveis | todas | Pendente, Parcial, Paga, Atrasada (nunca Projetada: todas as parcelas são lançadas na criação) | Transferida, Paga, Atrasada (fatura vencida em aberto) |
| Valor principal | valor previsto | valor da parcela | valor da parcela |
| Valor secundário | pago | pago | nenhum: o valor inteiro é sempre transferido para a fatura, então a situação ("Transferida" / "Paga") já diz tudo |
| Ações por ciclo | Ver lançamentos; registrar pagamento (desativado) | nenhuma por ora | nenhuma por ora |
| Acima da lista | navegador de horizonte + filtro de situação | seletor de ano (lista finita) | seletor de ano |

## O que o design precisa decidir

1. **Anatomia única:** quais elementos toda linha tem (título, subtítulo, vencimento, situação, valor principal, valor secundário) e quais são opcionais por contexto.
2. **Mobile × desktop:** a mesma informação nos dois, ou o desktop mostra mais? Hoje cada um mostra uma parte diferente.
3. **Situação:** um único conjunto de textos e cores para as 7 situações, incluindo "Transferida" (resolvendo as divergências acima). "Não lançada" só existe como opção de filtro, não como situação de uma linha.
4. **Valor secundário:** como mostrar o pago quando existe e como a linha fica quando o contexto não tem valor secundário (parcela no cartão), sem confundir pago com transferido.
5. **Projetado:** manter o visual esmaecido, itálico e riscado?
6. **Linha sem ações:** quando o contexto não tem ações por ciclo (parcelamento), a linha é clicável? Abre o quê?
7. **Estado vazio:** um texto neutro que sirva a recorrência e a parcelamento, com e sem filtro.
8. **Navegação acima da lista:** o navegador de horizonte e o seletor de ano fazem parte do componente ou ficam fora, em cada tela? Os dois deveriam ser o mesmo controle?
9. **Carregamento e erro:** esqueleto com a forma da lista; se a lista falhar, aviso só na seção, e o resto da tela continua funcionando.

## Fora de escopo

- Ações novas por ciclo (pagar parcela, ver perfil da parcela).
- Histórico de ajustes e estornos.
- Faturas de cartão no perfil do cartão (usam outro controle hoje, o navegador de faturas; fica para depois, mas a anatomia não deve impedir).
