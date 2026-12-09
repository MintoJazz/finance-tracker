# Implementar tela com mock

Leia quando: uma tela nova (ou redesenhada) precisa ser construída e validada antes de existir backend para ela.
Não se aplica a: ligar ao backend real (`connect-mock-to-backend.md`) ou só ajustes visuais.

## Entrada (o que você precisa receber)

Uma descrição da tela com, para cada superfície (página, perfil, modal, wizard, lista):

- **Dados exibidos** — o que aparece e o que é principal ou secundário;
- **Ações** — o que o usuário pode fazer e como (navega, abre modal, confirma, executa direto);
- **Estados** — carregando, vazio, erro, arquivado, não encontrado e qualquer outro específico da tela;
- **Desktop vs mobile** — o que muda entre os dois.

Se algum desses itens faltar ou for ambíguo, **pare e pergunte**. Não invente dado, ação ou estado.

## Saída (o que você deve entregar)

1. **Tela no formato final:** rota, views, hooks, actions e componentes já seguindo as regras `DIR-FE`. O único ponto falso é a origem dos dados.
2. **Mock só na factory:** `infra/factories/` é o único arquivo de produção que importa `infra/mock/` (exceção da `DIR-ARQ-012`).
3. **Tipos em `models/`:** todo dado que a UI lê e todo payload que ela envia, com schemas Zod de entrada (`DIR-FE-010`).
4. **Um cenário de mock por estado:** cada estado da entrada pode ser reproduzido.
5. **Ficha de entrega:** `.agents/handoff/<modulo>-<tela>.md` (formato abaixo). É o que `connect-mock-to-backend.md` vai ler.

## Antes de começar

- Ler `.agents/rules/frontend.md` e, de `architecture.md`, `DIR-ARQ-001`, `002`, `004`, `006` e `012`.
- Usar um módulo consolidado (ex.: `modules/wallets`) como referência de estrutura, nunca um módulo listado em `backlog/legacy-frontend.md` para a regra em questão.
- Quando uma regra tocada tiver `Implementa: DIR-UX-xxx`, ler só essa regra no `ux.md`.

## Passos (na ordem)

1. **Tipos (`models/`):** modelos de leitura, schemas de entrada por operação (`DIR-FE-010`) e schemas de `searchParams` (`DIR-FE-003`/`007`). Datas marcadas como civis (`YYYY-MM-DD`) ou instantes (`Date`) (`DIR-ARQ-002`).
2. **Use cases mockados (`infra/mock/<modulo>/`):** um objeto por leitura/mutação com **a mesma assinatura do use case real** (`execute(input): Promise<Result<T>>`, `DIR-ARQ-006`), devolvendo o cenário ativo. Mutação com erro de regra devolve `failure("<mensagem que o usuário vê>")`; erro técnico devolve falha genérica (`DIR-ARQ-004`).
3. **Cenários (`infra/mock/<modulo>/scenarios.ts`):** um cenário nomeado por estado da entrada, mais limite de paginação e erro de regra de cada mutação. Troca-se o cenário ativo por uma constante neste arquivo, nunca por URL ou estado da UI.
4. **Factory (`infra/factories/`):** expor os use cases mockados com os nomes que os reais terão.
5. **Actions (`ui/actions/`):** pipeline final `getSession` → `safeParse` → Factory → `Result`, sem `try/catch` (`DIR-FE-008`), com `revalidatePath` (`DIR-FE-009`).
6. **Rota (`app/.../page.tsx`):** carregar via Factory (`DIR-FE-001`, `019`), validar `params`/`searchParams` (`DIR-FE-003`), sessão, `notFound()` e `ErrorView` (`DIR-FE-002`), viewport (`DIR-FE-018`). Seções secundárias com leitura própria, para falharem sozinhas.
7. **Views e hooks (`ui/views/`):** estrutura adaptativa (`DIR-FE-006`), `menu-actions/` por superfície (`DIR-FE-014`), toasts finais tratando `result.success` (`DIR-FE-011`), esqueleto e submit (`DIR-FE-012`), arquivar/restaurar (`DIR-FE-015`), status (`DIR-FE-016`), formatação (`DIR-FE-017`).
8. **Percorrer os cenários:** ativar cada cenário e conferir a tela contra os estados da entrada.
9. **Validar:** `npm run typecheck`, `npx eslint <arquivos-tocados>` e `grep -rn "infra/mock" app modules/<modulo>/ui modules/<modulo>/application` (deve vir vazio).
10. **Ficha de entrega:** preencher `.agents/handoff/<modulo>-<tela>.md`.

## Ficha de entrega (formato)

```md
# Entrega: <tela> (`<modulo>`)

## Leituras
| Use case (nome na factory) | Entrada | Saída (`models/`) | Usado por | Paginação/filtros |

## Mutações
| Action | Use case | Schema de entrada | Saída | Erros de regra → mensagem |

## Decisões de borda
- <ex.: reenvio da mesma operação → erro "X" / idempotente>
- <ex.: lista sem itens → estado vazio, não `notFound()`>

## Cenários de mock
| Cenário | Estado que exercita |

## Pendências para a conexão
- <o que o mock simplificou e o backend precisa garantir (ex.: ordenação, cálculo derivado)>
```

## Regras que mais importam

- **Mais propensas a quebrar:** `DIR-ARQ-012` (mock fora da factory), `DIR-FE-001`/`002`/`003`/`008`/`011`, `DIR-FE-007` (mock filtrando/paginando no cliente).
- **Também aplicáveis:** `DIR-FE-006`/`010`/`012`/`014`–`020`, `DIR-ARQ-001`/`002`/`004`/`006`.

## Decisões que NÃO são suas

- Dado, ação ou estado que não veio na entrada.
- Texto das mensagens de erro de regra: propor na ficha e pedir confirmação.
- Comportamento de borda que a entrada não define: perguntar e registrar a resposta em "Decisões de borda".
- Alterar outras telas/rotas ou refatorar legado fora do escopo.

## Armadilhas

- Importar cenário direto na view "só pra testar": viola `DIR-ARQ-012` e sobrevive à conexão.
- Mock que filtra/pagina tudo em memória sem respeitar os `searchParams`: a tela parece pronta, mas o contrato de paginação não foi exercitado.
- Toast de simulação ou flag `mocked` na UI: não usar. O mock é invisível para a UI.
- Novo tipo criado dentro de `infra/mock/` e importado pela UI: tipos sempre em `models/`.
