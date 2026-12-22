# Definir o contrato de dados de uma tela

Leia quando: uma tela nova já tem design e falta definir o que ela pede e recebe, antes do frontend e do backend.
Não se aplica a: desenhar a tela, construir a UI ou ligar ao backend real (`connect-mock-to-backend.md`).

> **Situação:** candidato; atualizado para a estrutura `domain/` + `features/` em 22/12/2026. Executado uma vez (perfil do parcelamento, 12/12/2026, ainda na estrutura antiga). Passa a validado quando uma 2ª execução, numa tela sem ciclos, passar sem ajuste.

## Entrada

O design da tela: para cada superfície, os dados exibidos, as ações e os estados. A diferença entre desktop e mobile não entra.

## O que é contrato

Se a resposta muda o **formato ou o significado** do que a tela recebe, é contrato. Se só muda **como o valor é obtido** (consulta, cálculo, gravação), é do `connect-mock-to-backend.md`.

## Passos

1. **Inventariar.** Para cada dado e ação do design, dizer se alguma `factory.ts` já exporta função real (reusa, `DIR-APP-006`) ou se falta contrato. O que não é desta iteração sai aqui, com o registro de que ficou fora.
2. **Achar a referência.** Para cada contrato que falta, identificar o **tipo de problema** (lista, lista ao longo do tempo, detalhe, formulário, ação), e não o assunto da tela. Apontar a diretriz e o arquivo que já resolvem esse tipo. Conferir no código que o arquivo existe: regra pode descrever um alvo ainda não implementado. Sem referência, **parar**: o padrão é feito antes, em ciclo próprio.
3. **Partir da referência.** O contrato novo começa igual a ela. Tudo o que ficar diferente é um desvio, com o motivo.
4. **Checkpoint (obrigatório, antes de qualquer código).** Apresentar só três coisas e aguardar aprovação:
   - **Copiado de:** a referência de cada contrato.
   - **Diferente:** os desvios, com o motivo.
   - **Dúvidas:** só as de significado que nenhuma regra nem o design respondem, cada uma com recomendação.
5. **Executar.** Tipo de leitura em `domain/<entidade>/models/` (`DIR-ARQ-015`) e schema de entrada em `features/<f>/schemas/` (`DIR-FE-010`). O mock fica em `features/<f>/mocks.ts` (nunca em `infra/mock/`, `DIR-ARQ-012`) e a `features/<f>/factory.ts` exporta a função já na assinatura definitiva do use case: `(session, input) => Promise<Result<T>>` (`DIR-APP-002`), devolvendo o mock.
6. **Validar.** `npm run typecheck`, `npm test`, `npm run check:rules` e `npx eslint <arquivos-tocados>`.

## Saída

Contrato e mock, entregues pela `factory.ts` da feature. O frontend consome o mock; o `connect-mock-to-backend.md` usa o mesmo contrato como alvo e troca o mock pelo real. As simplificações do mock ficam em comentário no próprio arquivo de mock.

**Não faz:** UI, consulta, cálculo no backend, gravação.

**Pronta quando:** a validação passa, todo dado e ação da iteração tem função exportada pela `factory.ts` da feature e todo desvio foi aprovado.

## Regras que mais importam

- **Formato:** `DIR-ARQ-001` (lista paginada ou por horizonte), `DIR-ARQ-002` (datas), `DIR-APP-002` (`Result<T>`), `DIR-FE-010` (schemas de entrada).
- **Reuso:** `DIR-FE-022` (componentes canônicos e seus contratos), `DIR-ARQ-015`/`016` (níveis de leitura e referência a outra entidade).
- **Mock:** `DIR-ARQ-012` (nenhum código de produção importa de `infra/mock/`); onde a feature mora e como se divide: `DIR-ARQ-017` e `DIR-FE-025`.

## Decisões que NÃO são suas

- Aprovar um desvio da referência.
- O que muda a tela (estado, mensagem ou ação nova): volta ao design.
- Regra de negócio que falta ou se contradiz: o usuário decide e ela vai para `.agents/rules/business/domain.md`.

## Armadilhas (da 1ª execução)

- **Palavra do design virar formato.** "Seletor de ano" virou `{ year, years, cycles }`, quando o projeto já pagina séries temporais por horizonte. Se o design diverge do padrão, apontar a divergência.
- **Puxar a etapa seguinte para cá.** Conexão com o backend e ações fora da iteração não são discutidas aqui.
- **Perguntar o que já está decidido.** Reler o design e as regras antes de levar uma dúvida ao checkpoint.
- **Simular carregando e erro na factory.** O lugar dos estados técnicos é o playground do componente (`app/(private)/playground/`).

**Limite conhecido:** nada automático garante que um desvio foi declarado. O checkpoint é a trava, e por isso precisa ser curto.
