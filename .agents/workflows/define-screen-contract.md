# Definir o contrato de dados de uma tela

Leia quando: já se sabe o que uma tela nova mostra e permite (ver Entrada) e falta definir o que ela pede e recebe, antes do frontend e do backend.
Não se aplica a: desenhar a tela, construir a UI ou ligar ao backend real (`connect-mock-to-backend.md`).

> **Situação:** candidato; atualizado para a estrutura `domain/` + `features/` em 22/12/2026 e ajustado no mesmo dia (toda função da feature nova é mock; o `mocks.ts` lista o que o mock finge). Executado uma vez (perfil do parcelamento, 12/12/2026, ainda na estrutura antiga). Passa a validado quando uma 2ª execução, numa tela sem ciclos, passar sem ajuste.

## Entrada

Só o que é específico da tela, por superfície, em linguagem de negócio (sem tabela, componente nem tipo de controle). Descreva a necessidade, não a solução: "ver as parcelas um ano por vez", e não "seletor de ano". A diferença entre desktop e mobile não entra.

```text
## <superfície>
- Mostra: <informações, uma por linha, com o significado quando não for óbvio>
- Permite: <ações>
- Percorre: <tudo de uma vez | por período | com filtro por X | paginado>
- Estados desta tela: <só os que não são padrão e cuja resposta já se sabe>

## Fora desta iteração
```

O resto o agente acha no repo e confere antes de confiar: o significado dos conceitos e as situações (`DIR-DOM`), os padrões de formato (regras abaixo), a referência do passo 2 e os tipos que já existem em `domain/*/models`.

**Pré-condições (se faltar, parar):** todo componente ou contrato canônico necessário existe no código; as `DIR-DOM` envolvidas não se contradizem.

## O que é contrato

Se a resposta muda o **formato ou o significado** do que a tela recebe, é contrato. Se só muda **como o valor é obtido** (consulta, cálculo, gravação), é do `connect-mock-to-backend.md`.

## Passos

1. **Inventariar.** Para cada dado e ação da entrada, dizer se o **tipo** já existe em `domain/*/models` (reusa) ou se falta contrato. Toda função da factory da feature nova devolve mock, mesmo quando outra feature já tem uma leitura ou um comando real equivalente: ligar ao real, e decidir como compor (`DIR-APP-006`), é do `connect-mock-to-backend.md`. Assim todo estado de dado vem do mock, sem depender da seed. O que não é desta iteração sai aqui, com o registro de que ficou fora.
2. **Achar a referência.** Para cada contrato que falta, identificar o **tipo de problema** (lista, lista ao longo do tempo, detalhe, formulário, ação), e não o assunto da tela. Apontar a diretriz e o arquivo que já resolvem esse tipo. Conferir no código que o arquivo existe: regra pode descrever um alvo ainda não implementado. Sem referência, **parar**: o padrão é feito antes, em ciclo próprio.
3. **Partir da referência.** O contrato novo começa igual a ela. Tudo o que ficar diferente é um desvio, com o motivo. Antes de propor um campo novo, mostrar por que os que já existem não bastam: o que dá para inferir de outro campo (ex.: o grupo, pela situação) não entra no contrato.
4. **Checkpoint (obrigatório, antes de qualquer código).** Apresentar só estas quatro coisas e aguardar aprovação:
   - **Copiado de:** a referência de cada contrato.
   - **Diferente:** os desvios, com o motivo.
   - **Casos de borda:** os que a entrada não responde, descobertos na análise, cada um com uma proposta e o destino: falha de leitura ou ação (vira `failure("mensagem")` no mock), conflito ou lacuna de regra (vai para `DIR-DOM`) ou mudança no que a pessoa vê (volta ao design).
   - **Dúvidas:** só as de significado que nenhuma regra nem a entrada respondem, cada uma com recomendação.
5. **Executar.** Leitura de uma entidade (`EntityOption`, `XSummary`, `XDetails`) fica em `domain/<entidade>/models/` (`DIR-ARQ-015`). Resposta que só uma tela usa (totais, agrupamentos, simulação) fica na feature (`DIR-ARQ-017`), montada com os tipos do domínio. Schema de entrada em `features/<f>/schemas/` (`DIR-FE-010`). O mock fica em `features/<f>/mocks.ts` (nunca em `infra/mock/`, `DIR-ARQ-012`), cobrindo todos os estados de dado da tela, com um comentário no topo listando **o que o mock finge** (ordenação, cálculo derivado, suposições sobre os dados), para o connect garantir no real, e a `features/<f>/factory.ts` exporta a função já na assinatura definitiva do use case: `(session, input) => Promise<Result<T>>` (`DIR-APP-002`), devolvendo o mock.
6. **Validar.** `npm run typecheck`, `npm test`, `npm run check:rules` e `npx eslint <arquivos-tocados>`.

## Saída

Contrato e mock, entregues pela `factory.ts` da feature. O frontend consome o mock; o `connect-mock-to-backend.md` usa o mesmo contrato como alvo e troca o mock pelo real. O que o mock finge fica no comentário do topo do `mocks.ts`, e só lá: não vai para documento à parte.

**Não faz:** UI, consulta, cálculo no backend, gravação.

**Pronta quando:** a validação passa, todo dado e ação da iteração tem função exportada pela `factory.ts` da feature, todo estado de dado da tela é alcançável pelo mock, o topo do `mocks.ts` lista o que o mock finge, todo caso de borda aprovado com destino no mock tem a mensagem de falha correspondente nele e todo desvio foi aprovado.

## Regras que mais importam

- **Formato:** `DIR-ARQ-001` (lista paginada ou por horizonte), `DIR-ARQ-002` (datas), `DIR-APP-002` (`Result<T>`), `DIR-FE-010` (schemas de entrada).
- **Reuso:** `DIR-FE-022` (componentes canônicos e seus contratos), `DIR-ARQ-015`/`016` (níveis de leitura e referência a outra entidade).
- **Mock:** `DIR-ARQ-012` (nenhum código de produção importa de `infra/mock/`); onde a feature mora e como se divide: `DIR-ARQ-017` e `DIR-FE-025`.

## Decisões que NÃO são suas

- Aprovar um desvio da referência.
- O que muda a tela (estado, mensagem ou ação nova): volta ao design.
- Regra de negócio que falta ou se contradiz: o usuário decide e ela vai para `.agents/rules/business/domain.md`.

## Armadilhas (da 1ª execução)

- **Palavra da entrada virar formato.** "Seletor de ano" virou `{ year, years, cycles }`, quando o projeto já pagina séries temporais por horizonte. Se a entrada diverge do padrão, apontar a divergência.
- **Puxar a etapa seguinte para cá.** Conexão com o backend e ações fora da iteração não são discutidas aqui.
- **Perguntar o que já está decidido.** Reler a entrada e as regras antes de levar uma dúvida ao checkpoint.
- **Simular carregando e erro na factory.** O lugar dos estados técnicos é o playground do componente (`app/(private)/playground/`).

**Limite conhecido:** nada automático garante que um desvio foi declarado. O checkpoint é a trava, e por isso precisa ser curto.
