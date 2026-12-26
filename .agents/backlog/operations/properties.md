# Propriedades do desenho

Uma operação é ampla de propósito: do lançamento mais simples a composições complexas. Por isso o desenho não é avaliado contra uma lista de casos, que puxa a estrutura para esses casos, e sim contra propriedades que valem para qualquer operação. Uma escolha de desenho é aceita quando preserva todas elas.

## Escopo da primeira etapa

O comportamento atual: lançamentos em carteiras e em cartões, escolha da fatura no cartão e categoria e subcategoria escolhidas ou criadas no caminho. Nada novo entra. O comportamento atual é a referência, protegido por specs de caracterização.

## Propriedades

1. **O caso mínimo continua mínimo.** Sem nenhuma intenção ativa, a operação é um lançamento completo, e intenções inativas não acrescentam passo, campo nem custo.
2. **Uma intenção nova entra sem alterar o motor, a moldura do assistente nem outras intenções.** Só o registro muda.
3. **O contrato de uma intenção é fechado.** Ela declara a própria fatia, os passos, quando é oferecida, a compatibilidade com outras, o que acrescenta ao plano e o que mostra na revisão. Nada fora disso.
4. **Intenções não se conhecem por código**, só pelo que declaram (compatibilidade, ponteiros do plano).
5. **O plano grava em qualquer domínio pela escrita do dono**, numa transação só, com um handler por tipo de nó. `operations` não grava nada por conta própria.
6. **O plano referencia o que já existe ou o que o próprio plano cria**, sem limite de quantos nós ou de que tipo.
7. **O plano não assume um espaço só.** O contrato não impede que um nó pertença a outro espaço, mesmo que isso não seja implementado agora.
8. **A entrada é universal.** Qualquer tela abre a operação, e a origem no máximo pré-preenche.
9. **Cada viewport tem os próprios passos**, sem que isso multiplique o código de uma intenção.
10. **Nada que tem dono é reimplementado.** Formato dos dados, regra, escrita e tela vêm do domínio dono (`DEC-031`).

## Pronto quando

O comportamento atual é reproduzido e uma intenção hipotética qualquer cabe sem quebrar nenhuma propriedade.
