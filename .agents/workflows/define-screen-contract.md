# Definir o contrato de dados de uma tela

Leia quando: uma tela nova já tem design e falta definir o que ela pede e recebe, antes do frontend e do backend.
Não se aplica a: desenhar a tela, construir a UI ou ligar ao backend real (`connect-mock-to-backend.md`).

> **Situação:** candidato. Executado uma vez (perfil do parcelamento, 12/12/2026). Passa a validado quando uma 2ª execução, numa tela sem ciclos, passar sem ajuste.

## Entrada

O design da tela: para cada superfície, os dados exibidos, as ações e os estados. A diferença entre desktop e mobile não entra.

## O que é contrato

Se a resposta muda o **formato ou o significado** do que a tela recebe, é contrato. Se só muda **como o valor é obtido** (consulta, cálculo, gravação), é do `connect-mock-to-backend.md`.

## Passos

1. **Inventariar.** Para cada dado e ação do design, dizer se a factory já tem método real (reusa) ou se falta contrato. O que não é desta iteração sai aqui, com o registro de que ficou fora.
2. **Achar a referência.** Para cada contrato que falta, identificar o **tipo de problema** (lista, lista ao longo do tempo, detalhe, formulário, ação), e não o assunto da tela. Apontar a diretriz e o arquivo que já resolvem esse tipo. Conferir no código que o arquivo existe: regra pode descrever um alvo ainda não implementado. Sem referência, **parar**: o padrão é feito antes, em ciclo próprio.
3. **Partir da referência.** O contrato novo começa igual a ela. Tudo o que ficar diferente é um desvio, com o motivo.
4. **Checkpoint (obrigatório, antes de qualquer código).** Apresentar só três coisas e aguardar aprovação:
   - **Copiado de:** a referência de cada contrato.
   - **Diferente:** os desvios, com o motivo.
   - **Dúvidas:** só as de significado que nenhuma regra nem o design respondem, cada uma com recomendação.
5. **Executar.** Tipo e schema de entrada em `models/`, mock em `infra/mock/` e método na factory que entrega o mock, já na forma definitiva: `make…().execute(input)` → `Result<T>`.
6. **Validar.** `npm run typecheck`, `npm test`, `npm run check:rules` e `npx eslint <arquivos-tocados>`.

## Saída

Contrato e mock, entregues pela factory. O frontend consome o mock; o `connect-mock-to-backend.md` usa o mesmo contrato como alvo e troca o mock pelo real. As simplificações do mock ficam em comentário no próprio arquivo de mock.

**Não faz:** UI, consulta, cálculo no backend, gravação.

**Pronta quando:** a validação passa, todo dado e ação da iteração tem método na factory e todo desvio foi aprovado.

## Regras que mais importam

- **Formato:** `DIR-ARQ-001` (lista paginada ou por horizonte), `DIR-ARQ-002` (datas), `DIR-ARQ-006` (`Result<T>`), `DIR-FE-010` (schemas de entrada).
- **Reuso:** `DIR-FE-022` (componentes canônicos e seus contratos), `DIR-ARQ-015`/`016` (níveis de leitura e referência a outra entidade).
- **Mock:** `DIR-ARQ-012` (só a factory importa `infra/mock/`).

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
