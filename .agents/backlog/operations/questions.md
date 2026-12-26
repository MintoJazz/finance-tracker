# Perguntas de desenho

Respondidas em 22/12/2026 (`DEC-030`, `DEC-031`, `design.md`). Cada resposta é avaliada contra **todos** os cenários de `scenarios.md` e vira uma `DEC`. "Já discutido" registra o que apareceu na conversa de 18/12/2026, sem valor de decisão.

## Q-01. Contrato de uma intenção

O que é regra da operação (vale com ou sem assistente) e o que é apresentação no assistente?

- **Já discutido:** schema da fatia, validação, compatibilidade (`excludes`/`requires`/`implies`) e contribuição ao plano parecem regra. Passos, ordem, oferta (rótulo, ícone, onde aparece), ativação automática e cartão de resumo parecem apresentação. Separar evita que o domínio carregue o assistente e que a feature carregue a regra de gravação.
- **Em aberto:** onde fica cada lado; se `excludes`/`requires` são regra ou apresentação; como os dois lados se referenciam sem import cruzado.

- **Resposta (22/12/2026):** Regra (fatia, validação, compatibilidade, contribuição ao plano) em `domain/operations/core/intents/`; apresentação (passos, oferta, ativação, resumo) na feature de extensão. `excludes`/`requires`/`implies` são regra. (`DEC-030`)

## Q-02. O motor fica, é simplificado ou é reescrito?

Ponto fixo, grafo com ordem topológica, quadro de ponteiros e portas.

- **Já discutido:** com 3 intenções e 2 tipos de nó, parece máquina demais; com os cenários previstos (cobrança para outro espaço, parcelamento, rateio, cartão de cada membro), se justifica.
- **Em aberto:** decidir contra os cenários-guia, não contra o código atual.

- **Resposta (22/12/2026):** O motor fica (grafo, ponteiros, portas), desacoplado: o interpretador usa `core/pointers.ts` sem chamar o compilador. (`DEC-030`)

## Q-03. O interpretador é genérico?

- **Já discutido:** o que ele faz (passos ativos, ofertas, ponto fixo) é mecanismo de assistente, sem vocabulário de domínio, e poderia ir para `components/wizard` ou `lib/`. Hoje depende do compilador para os ponteiros (acoplamento 2 de `architecture.md`).
- **Em aberto:** se a dependência sai limpa (injeção do cálculo de ponteiros) ou se ele fica junto do hospedeiro.

- **Resposta (22/12/2026):** Genérico, em `domain/operations/core/flow.ts`, recebendo o fluxo das extensões. (`DEC-030`)

## Q-04. Onde mora cada parte, sem módulo escondido nem god feature

- **Já discutido:**
  - Pôr motor, fluxos, passos e intenções (com use case e action) dentro de uma feature recria `modules/operations` com outros nomes.
  - Pôr as declarações inteiras em `domain/operations` faz o domínio carregar o assistente.
  - Separar por natureza: o que a operação **é** (rascunho, plano, compilador, regras das intenções) em `domain/operations`; o que o usuário **faz** (o assistente: tela, executar, leituras, passos desenhados) numa feature com a anatomia normal; peças iguais às de outras telas em `domain/<dono>/ui`; mecanismo genérico em global.
  - Intenção nunca vira feature: não roda sozinha.
- **Em aberto:** a estrutura final da feature que hospeda o assistente quando as intenções crescerem sem teto; uma feature ou várias; como a apresentação de cada intenção fica independente das outras (checagens no `check:rules`).

- **Resposta (22/12/2026):** Domínio do topo + anfitriã de tamanho fixo + uma feature de extensão por intenção, juntadas só em `app/`. Ver `design.md`. (`DEC-030`)

## Q-05. Escrita dos domínios dentro da transação da operação

- **Já discutido:** a regra de cada gravação é do dono (lançamento → `movements`; categoria → `categories`). O handler só traduz "nó do plano" em chamada ao dono, e a factory liga o handler ao repositório do dono preso à transação (`bind*Repository(tx)`). Efeito sem dono indica uma entidade nova (`domain/<entidade>` novo).
- **Em aberto:** o contrato de escrita que cada domínio expõe; como os handlers recebem a transação; validações de domínio dentro do plano.

- **Resposta (22/12/2026):** Handlers montados na factory da anfitriã, ligando cada tipo de nó à porta única de escrita do dono presa à transação; `executePlan` só recebe o mapa. Onde fica o registro de handlers segue em aberto (`design.md`). (`DEC-030`, `DEC-031`)

## Q-06. Operações em mais de um espaço

- **Já discutido:** uma cobrança nasce no espaço de quem paga e aparece no espaço de quem deve. O executor recebe um `contextId` só, e `runWithSpaceAccess` checa um espaço só.
- **Em aberto:** espaço por nó; checagem de acesso por nó; quem pode criar o quê no espaço do outro; uma transação ou várias.

- **Resposta (22/12/2026):** `contextId` opcional por nó (padrão: o da operação); o use case checa o acesso a cada espaço distinto. Planos com mais de um espaço de fato ficam fora da primeira etapa. (`DEC-030`)

## Q-07. Passos por viewport

- **Já discutido:** desktop e mobile têm passos diferentes, não só disposição diferente, então os passos de cada viewport são escritos à mão. Gerar as duas viewports por declaração foi descartado. As peças de dentro dos passos vêm do dono quando são as mesmas em outra tela (paleta, grade de ícones, linha de ciclo, navegador de anos, linha de conta); o passo em si é do assistente.
- **Em aberto:** onde mora cada passo; quando um passo tem um arquivo só ou um por viewport.

- **Resposta (22/12/2026):** Passos base na anfitriã; passos de intenção na extensão; arquivos desktop/mobile só onde diferem; peças iguais às de outras telas vêm de `domain/<dono>/ui`. (`DEC-030`, `DEC-031`)

## Q-08. Leituras de opções

Contas, categorias, faturas, membros, espaços.

- **Já discutido:** com um consumidor só, a leitura fica com o consumidor (`DIR-APP-006`); vira capacidade só com consumidor fora das operações. Hoje parte é carregada na abertura e parte sob demanda, com `useEffect` no mount (`DIR-FE-019`).
- **Em aberto:** carga inicial × sob demanda por passo; onde ficam as leituras de cada intenção.

- **Resposta (22/12/2026):** Opções iniciais pela Server Page via factory da anfitriã (`DIR-FE-019`); leituras de uma intenção por use case e action da própria extensão. (`DEC-030`)

## Q-09. Tipo do rascunho

- **Já discutido:** o tipo agregado é o acoplamento 1. Inferir o tipo do rascunho a partir das intenções registradas tiraria o arquivo central.
- **Em aberto:** viabilidade com o TypeScript e com os schemas Zod atuais.

- **Resposta (22/12/2026):** Base + `intents: Partial<IntentSlices>`, com os tipos inferidos do registro de regras. (`DEC-030`)

## Q-10. Entrada universal

- **Já discutido:** "pagar" abre a operação de qualquer tela, por rota (`operationHref`, `@modal`), e a tela de origem no máximo pré-preenche algo (seed).
- **Em aberto:** o contrato do seed (o que uma tela pode pré-preencher, incluindo intenções); validação (`DIR-FE-003`); onde fica a rota.

- **Resposta (22/12/2026):** Rota `@modal`; seed validado pelo schema do domínio; `operationHref` em `domain/operations/ui`. (`DEC-030`)

## Q-11. Revisão

- **Já discutido:** já é declarativa (`SummaryCard` com linhas tipadas e um renderizador).
- **Em aberto:** se o contrato aguenta os cenários-guia (várias pessoas, vários espaços, parcelas).

- **Resposta (22/12/2026):** Continua declarativa: dados da base em `core/summary.ts`, resumo de cada intenção na extensão, desenho em `domain/operations/ui`. (`DEC-030`)

## Q-12. Independência entre intenções

- **Já discutido:** intenções se conhecem só pelo que declaram (`requires`, `excludes`, ponteiros). Checagens possíveis: uma intenção não importa outra; só o catálogo importa as intenções; só a factory importa infra.
- **Em aberto:** as regras e checagens exatas, depois da Q-04.

- **Resposta (22/12/2026):** Checagens no `check:rules`: extensão não importa anfitriã nem outra extensão; só `wizard.tsx` importa extensões; regra não importa outra regra; só factories importam infra; nenhum domínio importa `operations`. (`DEC-030`)

## Q-13. Ações que continuam depois, por outra pessoa

Ex.: o devedor de uma cobrança responde a ela mais tarde.

- **Em aberto:** é a mesma operação, uma nova operação aberta com seed, ou outra ação do sistema? Qual entidade guarda o estado entre os dois momentos e quem é o dono dela?

- **Resposta (22/12/2026):** Fora da primeira etapa. O contrato não impede: uma continuação seria uma nova operação que referencia a entidade existente.
