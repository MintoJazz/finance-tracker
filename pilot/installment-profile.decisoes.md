# Perfil do parcelamento: decisões da tela

Imagens: desktop (1440 px), mobile (390 px, tela e gaveta aberta) e variações do card.
Tudo o que não tem número segue o perfil da recorrência.

## Correções aprovadas (12/12): valem sobre as imagens

As imagens em `pilot/showcase/` não foram refeitas. Onde elas divergem desta seção, vale esta seção.

**Decisões corrigidas**

- **2, progresso:** barra contínua, e não um segmento por parcela (o app aceita até 120 parcelas). O texto "X de N pagas" continua embaixo.
- **6, gaveta:** o valor se chama "Valor da parcela", e não "Valor previsto". A linha "Em aberto" não aparece quando a parcela vai para a fatura.

**Seguem o padrão do app, e não a imagem**

- "Em andamento" não tem selo; só "Atrasado" e "Quitado" têm.
- "Transferida" e "Quitado" são cinza.
- O link da fatura fica embaixo do período, com o texto "Fatura: Cartão Azul". Parcela mês a mês não tem link.
- No cabeçalho do desktop, até 3 ações ficam visíveis e o resto vai no "…".

**Dúvidas respondidas**

- Arquivar fica fora desta iteração.
- A lista abre no ano atual ou, se ele não tiver parcelas, no mais próximo que tenha.
- O ano não abre menu: só as setas.
- As demais dúvidas seguem o perfil da recorrência.

## Decisões numeradas

| # | Decisão | Imagens |
| --- | --- | --- |
| 1 | O valor principal do card é o saldo devedor, com o rótulo "Saldo devedor" e o ícone de olho para ocultar. | desktop, mobile, variações |
| 2 | O progresso aparece como "X de N pagas" (ex.: "2 de 10 pagas"), com uma barra acima do texto. | desktop, mobile, variações |
| 3 | O card mostra "Próximo vencimento" e "Término". Quando o parcelamento está quitado, o próximo vencimento mostra "Quitado". | desktop, mobile, variações (Notebook) |
| 4 | Abaixo do nome aparece o tipo: "Em fatura • nome do cartão" ou "Mês a mês". | desktop, mobile, variações |
| 5 | As parcelas ficam separadas por ano, com setas de anterior e próximo ao lado do ano. As setas param no primeiro e no último ano com parcelas: no Fogão, em 2026, a seta anterior está desativada. Os filtros de situação e de período da recorrência saem, e no mobile sai também o ícone de filtros da barra do ano. No desktop, a coluna "Ciclo" passa a se chamar "Parcela". | desktop, mobile |
| 6 | No mobile, tocar numa parcela abre a gaveta no padrão atual. No topo ficam o ícone da situação, "Parcela 3 de 10", o valor e "Venc. 22/12/2026" com o selo da situação. Abaixo vêm o bloco "Detalhes", com Valor previsto e Vigência, e o bloco "Vínculos", com uma linha "Fatura • Cartão Azul" que abre a fatura em que a parcela caiu. A gaveta não tem o bloco "Ações". | mobile (tela da direita) |
| 7 | As ações do parcelamento ficam no mesmo lugar das ações da recorrência: no botão "…" do cabeçalho no desktop e no botão "Ações" no mobile. Não há botões de pagar ou receber. Ações do menu: Editar nome, Trocar categoria, Ajustar valores e parcelas, Trocar cartão (só "Em fatura") e Ajustar vencimento (só "Mês a mês"). | desktop, mobile |

## Escolhas minhas

- **Progresso:** uma barra com um segmento por parcela. Os segmentos das parcelas pagas ficam escuros e os demais ficam cinza claro. O texto "X de N pagas" fica logo abaixo da barra. Com 12 parcelas os segmentos ficam mais estreitos, mas a barra continua legível.
- **Ordem do card:** de cima para baixo: faixa de cor e ícone da categoria, nome, tipo (4), categoria, selo da situação, saldo devedor (1), progresso (2) e, na faixa cinza do rodapé, onde a recorrência mostra os filtros, o próximo vencimento e o término (3).
- **Situação do parcelamento:** é um selo abaixo da categoria. Usei azul para "Em andamento", vermelho para "Atrasado" e verde para "Quitado".
- **Link para a fatura:** no desktop, o texto "Ver fatura" ocupa, na coluna Valor, o lugar onde a recorrência mostra "Pago: R$ …". No mobile, o link fica só na gaveta, na linha "Fatura".
- **Situação "Transferida" da parcela:** selo e ícone azuis, com o ícone de setas trocando de lado. "Paga" segue o verde da recorrência.

## Dúvidas

1. **Arquivar:** a entrada do design (`pilot/installment-profile.md`) inclui "Arquivar" nas ações, mas o pedido desta tela não inclui. Deixei fora do menu.
2. **Nome da situação:** o pedido usa "Em andamento", mas a entrada do design fala em "Ativo". Usei "Em andamento".
3. **Cores dos selos:** a cor de "Em andamento" e de "Transferida" não foi definida. As duas ficaram azuis e podem ser confundidas.
4. **Link da fatura sem número:** é uma decisão desta tela, mas nenhum dos números de 1 a 7 cobre o link. Também falta definir o texto do link e onde ele fica.
5. **Parcelas "Mês a mês":** não há fatura, então o que aparece no lugar de "Ver fatura" na lista e na gaveta? O exemplo da tela principal é só "Em fatura".
6. **Menu de ano:** na recorrência, clicar no ano abre uma lista de anos. Aqui deixei só as setas. Esse menu continua?
7. **Ano que abre primeiro:** não foi definido. A proposta provisória do contrato diz: o ano do próximo vencimento ou, se o parcelamento estiver quitado, o da última parcela.
8. **Botão "Editar" do desktop:** a recorrência tem um botão "Editar" separado do "…". Tirei esse botão porque "Editar nome" já está no menu. Confirmar.
9. **Parcela no desktop:** tocar numa parcela faz alguma coisa no desktop? Só o comportamento do mobile foi pedido.
10. **Atraso:** no card, o atraso aparece só no selo "Atrasado". O próximo vencimento já passou (05/12/2026), mas não ganhou destaque.
11. **Quitado e menu de ações:** as ações (ex.: Ajustar valores e parcelas) continuam disponíveis num parcelamento quitado?
12. **Gaveta:** não foi definido como a gaveta fecha (arrastar para baixo ou tocar fora).
13. **Bloco "Resumo" da gaveta:** no padrão atual, esse bloco mostra "Pago" e "Em aberto" com uma barra. Ele ficou fora da gaveta da parcela porque os dados não trazem o valor pago nem o valor em aberto de cada parcela. Falta definir quanto aparece como pago numa parcela "Transferida": R$ 0,00 ou R$ 180,00? A entrada do contrato (B5) diz que a situação já carrega a diferença entre transferida e paga, sem valor secundário.
14. **Rótulo "Valor previsto":** mantive o rótulo do padrão. Numa parcela de valor fixo, talvez "Valor" baste.
15. **Nome da fatura no vínculo:** a linha mostra só "Cartão Azul". O mês da fatura daria para identificá-la, mas os dados não trazem essa informação.
16. **Link da fatura no desktop:** na gaveta, a fatura fica em "Vínculos". Na lista do desktop, ficou como o texto "Ver fatura" na coluna Valor. Falta decidir se o desktop deve seguir o mesmo padrão de vínculo.
17. **Cor do valor na gaveta:** a gaveta da recorrência mostra o valor em vermelho, e a do ciclo pago, em neutro. Deixei neutro, como no ciclo.
