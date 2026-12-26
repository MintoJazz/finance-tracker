# Trilha de redesenho: `operations`

`operations` não segue a pipeline de migração dos outros módulos (`DEC-023`). Para os outros módulos, o desenho já existe e o trabalho é mover cada peça para o lugar certo. Aqui, o desenho ainda precisa ser feito. Esta pasta é o backlog desse redesenho.

## Premissa

Uma operação é uma **ação universal**. "Pagar" abre a mesma operação de qualquer tela, inclusive de uma tela sem relação com o que vai ser pago, e o que a operação vira depende só das intenções escolhidas dentro dela. Uma operação pode ser **muita coisa**: um lançamento simples, uma compra no cartão com a fatura escolhida, uma conta paga com cobrança para outro espaço, parcelada e rateada entre membros que pagam cada um no próprio cartão, ou combinações que ainda não existem. Ela pode tocar qualquer domínio do sistema.

Nenhum exemplo resume o problema. O desenho é avaliado contra as propriedades de `properties.md`, nunca contra casos.

## Congelamento enquanto o redesenho não começa

1. `modules/operations/**` só recebe **ajuste mecânico** exigido pela migração de outro módulo: troca de import, ligação na factory legada (`DIR-ARQ-023` permite `modules/*/infra/factories/**` → `domain/*/infra/instances.ts`). Nenhuma funcionalidade nova, nenhuma refatoração e nenhuma peça nova criada para ele.
2. **Tudo o que tocar `operations` vira item em `inbox.md`**: uma tela ou passo do assistente, uma peça que ele usaria, uma leitura de opções, um contrato que ele consome, uma regra que ele aplica. O item precisa ter contexto suficiente para ser retomado sem a conversa que o originou.
3. A migração de outro módulo **não muda o que `operations` consome** (contratos, actions, queries) além do ajuste mecânico. Se precisar mudar, mantenha o contrato antigo vivo e registre na inbox.
4. Uma peça de domínio que `operations` vai usar só é criada quando o dono já precisa dela por si, para outra tela. Se a única razão for `operations`, ela vai para a inbox.

Esta é a trilha ativa do projeto depois do fim da migração (22/12/2026). A regra de fronteira com o legado é a `DIR-ARQ-023`; as regras do módulo, `.agents/rules/legacy/modules.md`. O que ajudou o redesenho nos outros módulos está em "Preparação para `operations`" no checklist do checkpoint (`../refactor/plan.md`, histórico).

## Arquivos

- **`plan.md`**: fases da trilha, do recolhimento à migração.
- **`architecture.md`**: como o módulo funciona hoje, onde está acoplado e o que já é bom.
- **`owners.md`**: o que cada domínio dono já oferece a uma operação (modelo, regra, escrita, tela) e as lacunas, por etapa (`DEC-031`).
- **`design.md`**: o desenho aprovado (`DEC-030`, `DEC-031`), com contratos, caminho de uma operação e o que segue em aberto.
- **`properties.md`**: o critério do desenho (escopo da primeira etapa e propriedades). Substitui `scenarios.md`.
- **`questions.md`**: perguntas de desenho, com a resposta de cada uma.
- **`inbox.md`**: itens recebidos de outros trabalhos porque tocam `operations`.
- **`../refactor/modules/operations.md`**: dívida legada do módulo (continua valendo como insumo).

## Como registrar um item na inbox

Use o próximo número livre (`OPS-NNN`) e preencha:

- **Origem:** de onde veio (módulo, tarefa, data).
- **O que é:** a necessidade, em uma ou duas frases.
- **Por que toca `operations`:** qual parte do módulo usa, consome ou seria alterada.
- **Contexto:** arquivos envolvidos, o que já foi pensado ou decidido, dúvidas em aberto.
- **Relação com as perguntas:** quais itens de `questions.md` ele afeta.
- **Status:** aguardando, absorvido pelo desenho (com a `DEC`), resolvido na migração.
