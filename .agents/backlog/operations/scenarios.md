# Cenários-guia

O desenho de `operations` é avaliado contra este conjunto inteiro, nunca contra um cenário só. A lista é aberta e deve cobrir a abrangência de uma operação: o que ela pode criar, em quantos espaços, por quantas pessoas, em quantos momentos.

**Dono desta lista: você.** Os cenários abaixo são só os que apareceram até agora, anotados como ponto de partida. Corrija, complete e acrescente. A fase C de `plan.md` não começa sem esta lista.

## Formato

Para cada cenário:

- **Descrição:** o que o usuário quer fazer, nas palavras dele.
- **Entrada:** de onde ele começa (qualquer tela, sem relação obrigatória com a operação).
- **Intenções envolvidas:** existentes ou novas.
- **Domínios tocados** e **espaços envolvidos.**
- **Quem age e quando:** uma pessoa num momento, ou várias pessoas em momentos diferentes.
- **O que é gravado.**

## Cenários

### S-01. Lançamento simples

Pagar ou receber com uma carteira, com categoria existente.

### S-02. Compra no cartão com a fatura escolhida

A pessoa escolhe em qual fatura a compra entra (intenção `CHOOSE_CARD_INVOICE`).

### S-03. Pagar criando categoria ou subcategoria no caminho

Intenções `CREATE_CATEGORY` e `CREATE_SUBCATEGORY`; o lançamento usa a categoria criada na mesma transação.

### S-04. Conta paga com cobrança para outro espaço, parcelada e rateada

Uma conta de luz é paga, gera uma cobrança para outro espaço, é parcelada e rateada entre apenas dois membros, e cada um paga a sua parte no próprio cartão. Envolve quem pagou e os dois devedores.

### S-05 em diante

A preencher.
