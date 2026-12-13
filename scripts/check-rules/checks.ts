/**
 * Checagens estáticas das regras de `.agents/rules/` (arquitetura e frontend).
 * Cada checagem devolve os arquivos que violam; a catraca (`scripts/lib/ratchet.ts`) compara
 * com `allowlist.json`. Granularidade por arquivo: um arquivo legado listado pode ser
 * corrigido aos poucos, mas arquivo novo com violação falha.
 *
 * São heurísticas de texto: pegam o padrão óbvio e deixam o resto para revisão.
 */
import path from "node:path";

export interface SourceFile {
  /** Caminho relativo à raiz, com `/`. */
  path: string;
  content: string;
}

export interface CodeCheck {
  rule: string;
  id: string;
  description: string;
  /** Globs (relativos à raiz) dos arquivos inspecionados. */
  include: string[];
  /** Globs excluídos. */
  exclude?: string[];
  /** `true` quando o arquivo viola. */
  violates: (file: SourceFile, ctx: CheckContext) => boolean;
}

export interface CheckContext {
  /** Verdadeiro se o caminho relativo existe no conjunto de arquivos varrido. */
  exists: (relativePath: string) => boolean;
}

const UI = "modules/*/ui/**/*.{ts,tsx}";
/** Inclui o sufixo legado `.usecase.ts` (dois arquivos em `cycles`). */
const USE_CASES = "modules/*/application/use-cases/*.{use-case,usecase}.ts";
const SPECS_AND_STORIES = ["**/*.spec.ts", "**/*.spec.tsx", "**/*.stories.tsx"];

const has = (re: RegExp) => (file: SourceFile) => re.test(file.content);

/** Módulo dono de um caminho `modules/<m>/...`. */
export function moduleOf(filePath: string): string | null {
  const match = /^modules\/([^/]+)\//.exec(filePath);
  return match ? match[1] : null;
}

/** Imports de `@/modules/<outro>/ui/<subcaminho>` feitos de dentro de `modules/<m>/ui/`. */
export function hasDeepCrossModuleUiImport(file: SourceFile): boolean {
  const own = moduleOf(file.path);
  const re = /from\s+["']@\/modules\/([^/"']+)\/ui\/[^"']+["']/g;
  for (const match of file.content.matchAll(re)) {
    if (match[1] !== own) return true;
  }
  return false;
}

/**
 * `failure(...)` cujo argumento (até 3 linhas) usa a mensagem de uma exceção capturada
 * (`error`/`err`/`e`/`ex`.message, sem ser propriedade de outro objeto), fora de um bloco que
 * testa `instanceof ...DomainError` nas linhas anteriores.
 */
export function hasRawErrorMessageFailure(file: SourceFile): boolean {
  const lines = file.content.split("\n");
  return lines.some((line, i) => {
    if (!/\bfailure\(/.test(line)) return false;
    const window = lines.slice(i, i + 4).join("\n");
    const argument = window.slice(window.indexOf("failure("));
    if (!/^[^;]*?(?<![.\w])(error|err|e|ex)\.message\b/.test(argument)) return false;
    const before = lines.slice(Math.max(0, i - 4), i + 1).join("\n");
    return !/instanceof\s+\w*DomainError/.test(before);
  });
}

/**
 * `revalidatePath(..., "layout")` sem a justificativa que a `DIR-FE-009` exige
 * (comentário `// revalidate-layout: <motivo>` na linha imediatamente anterior).
 */
export function hasUnjustifiedLayoutRevalidation(file: SourceFile): boolean {
  const lines = file.content.split("\n");
  return lines.some(
    (line, i) =>
      /revalidatePath\([^)]*["']layout["']/.test(line) &&
      !/\/\/\s*revalidate-layout:\s*\S/.test(lines[i - 1] ?? ""),
  );
}

/** Use case de escrita: tudo que não começa com `get-`/`list-`. */
export function isWriteUseCase(filePath: string): boolean {
  const base = path.posix.basename(filePath);
  return !/^(get|list)-/.test(base);
}

export const CODE_CHECKS: CodeCheck[] = [
  // ---------------------------------------------------------------- Arquitetura
  {
    rule: "DIR-ARQ-002",
    id: "format-date-deprecated",
    description: "Importa `formatDate` (deprecado); use `formatCivilDate`/`formatInstant`",
    include: ["{app,components,hooks,modules,lib}/**/*.{ts,tsx}"],
    exclude: ["lib/formatters.ts", ...SPECS_AND_STORIES],
    violates: has(/import\s*(type\s*)?{[^}]*\bformatDate\b[^}]*}\s*from\s*["']@\/lib\/formatters["']/),
  },
  {
    rule: "DIR-ARQ-004",
    id: "failure-raw-error-message",
    description: "Use case devolve `failure(<erro>.message)` fora de `instanceof *DomainError`",
    include: [USE_CASES],
    violates: hasRawErrorMessageFailure,
  },
  {
    rule: "DIR-ARQ-005",
    id: "access-denied-without-warn",
    description: "Use case que checa acesso ao espaço sem `console.warn` na negação",
    include: [USE_CASES],
    violates: (f) => /spaceAccessProvider|getSpaceAccess/.test(f.content) && !/console\.warn\(/.test(f.content),
  },
  {
    rule: "DIR-ARQ-006",
    id: "use-case-implicit-return",
    description: "`execute` de use case sem tipo de retorno explícito",
    include: [USE_CASES],
    violates: has(/\bexecute\s*\([^)]*\)\s*{/),
  },
  {
    rule: "DIR-ARQ-008",
    id: "write-use-case-without-spec",
    description: "Use case de escrita sem `.spec.ts` irmão",
    include: [USE_CASES],
    exclude: ["**/*.spec.ts"],
    violates: (f, ctx) => isWriteUseCase(f.path) && !ctx.exists(f.path.replace(/\.ts$/, ".spec.ts")),
  },
  {
    rule: "DIR-ARQ-008",
    id: "service-without-spec",
    description: "Serviço puro de `application/services/` sem `.spec.ts` irmão",
    include: ["modules/*/application/services/*.ts"],
    exclude: ["**/*.spec.ts"],
    violates: (f, ctx) => !ctx.exists(f.path.replace(/\.ts$/, ".spec.ts")),
  },
  {
    rule: "DIR-ARQ-009",
    id: "prisma-in-unit-spec",
    description: "Spec unitário de `application/` importa o cliente Prisma",
    include: ["modules/*/application/**/*.spec.ts"],
    violates: has(/["']@\/lib\/(server\/)?prisma["']/),
  },
  {
    rule: "DIR-ARQ-009",
    id: "early-return-in-queries-spec",
    description: "Spec de queries com `return;` precoce (passa sem asserção)",
    include: ["modules/*/infra/**/*queries.spec.ts"],
    violates: has(/\breturn;/),
  },
  {
    rule: "DIR-ARQ-011",
    id: "raw-sql-outside-repositories",
    description: "`$queryRaw`/`$executeRaw` fora de `modules/*/infra/repositories/`",
    include: ["{app,components,hooks,lib,modules}/**/*.{ts,tsx}"],
    exclude: ["modules/*/infra/repositories/**", ...SPECS_AND_STORIES],
    violates: has(/\$(queryRaw|executeRaw)(Unsafe)?\s*[`(<]/),
  },
  {
    rule: "DIR-ARQ-012",
    id: "mock-import",
    description: "Código de produção importa de `infra/mock/`",
    include: ["{app,components,hooks,lib,modules}/**/*.{ts,tsx}"],
    exclude: ["**/infra/mock/**", ...SPECS_AND_STORIES],
    violates: has(/from\s+["'][^"']*\/infra\/mock\/[^"']*["']/),
  },

  // ---------------------------------------------------------------- Frontend
  {
    rule: "DIR-FE-001",
    id: "page-imports-action",
    description: "Page/layout importa `ui/actions` em vez de usar Factory",
    include: ["app/**/{page,layout}.tsx"],
    violates: has(/from\s+["']@\/modules\/[^"']+\/ui\/actions\//),
  },
  {
    rule: "DIR-FE-003",
    id: "page-manual-params",
    description: "Page valida params com `.parse()`/`Number()`/`parseInt` em vez de `safeParse`",
    include: ["app/**/page.tsx"],
    violates: has(/\.parse\(|\bNumber\(|\bparseInt\(/),
  },
  {
    rule: "DIR-FE-004",
    id: "settimeout-outside-route-modal",
    description: "`setTimeout` em UI/hook de módulo ou hook global fora de `useRouteModal`",
    include: [UI, "hooks/*.ts"],
    exclude: ["hooks/use-route-modal.ts", "hooks/use-debounce.ts"],
    violates: has(/\bsetTimeout\(/),
  },
  {
    rule: "DIR-FE-004",
    id: "modal-slot-in-subroute",
    description: "Slot `@modal` declarado em subrota em vez da raiz do módulo",
    include: ["app/(private)/*/*/@modal/**/*.tsx"],
    violates: () => true,
  },
  {
    rule: "DIR-FE-006",
    id: "views-shared-ts",
    description: "`shared.ts` em `ui/views/` (lógica comum vai para hooks/)",
    include: ["modules/*/ui/views/**/shared.ts"],
    violates: () => true,
  },
  {
    rule: "DIR-FE-008",
    id: "action-without-session",
    description: "Server Action sem `getSession` (o proxy não protege POST)",
    include: ["modules/*/ui/actions/**/*.ts"],
    // Públicas por definição: criam ou encerram a sessão.
    exclude: ["modules/auth/ui/actions/{login,signup,logout}.action.ts"],
    violates: (f) => /["']use server["']/.test(f.content) && !/getSession\(/.test(f.content),
  },
  {
    rule: "DIR-FE-008",
    id: "action-try-catch",
    description: "Server Action com `try/catch` local",
    include: ["modules/*/ui/actions/**/*.ts"],
    violates: has(/\btry\s*{/),
  },
  {
    rule: "DIR-FE-008",
    id: "action-parse",
    description: "Server Action usa `.parse()` em vez de `safeParse`",
    include: ["modules/*/ui/actions/**/*.ts"],
    violates: has(/\.parse\(/),
  },
  {
    rule: "DIR-FE-008",
    id: "action-error-message",
    description: "Server Action expõe `<erro>.message`",
    include: ["modules/*/ui/actions/**/*.ts"],
    violates: has(/\b(error|err|e)\.message\b/),
  },
  {
    rule: "DIR-FE-009",
    id: "revalidate-layout",
    description:
      "`revalidatePath(..., \"layout\")` sem justificativa `// revalidate-layout: <motivo>` na linha anterior",
    include: ["modules/*/ui/actions/**/*.ts"],
    violates: hasUnjustifiedLayoutRevalidation,
  },
  {
    rule: "DIR-FE-010",
    id: "schema-shape",
    description: "Acesso a `.shape.` de schema na UI",
    include: [UI],
    violates: has(/\.shape\./),
  },
  {
    rule: "DIR-FE-011",
    id: "throw-result-error",
    description: "Converte `!result.success` em `throw new Error(result.error)`",
    include: [UI, "hooks/*.ts"],
    violates: has(/throw\s+new\s+Error\([^)]*\.error\s*\)/),
  },
  {
    rule: "DIR-FE-013",
    id: "global-imports-module",
    description: "`components/` ou `hooks/` globais importam `@/modules/**`",
    include: ["components/**/*.{ts,tsx}", "hooks/**/*.{ts,tsx}"],
    violates: has(/from\s+["']@\/modules\//),
  },
  {
    rule: "DIR-FE-015",
    id: "router-refresh",
    description: "`router.refresh()` manual após escrita",
    include: [UI, "hooks/*.ts"],
    violates: has(/router\.refresh\(\)/),
  },
  {
    rule: "DIR-FE-015",
    id: "archive-query-param",
    description: "Diálogo de arquivar/restaurar aberto por query param",
    include: [UI, "hooks/*.ts"],
    violates: has(/(setParam|getParam)\(\s*["'](archive|restore)["']|[?&](archive|restore)=/),
  },
  {
    rule: "DIR-FE-016",
    id: "archived-literal",
    description: "Rótulo de arquivamento inline fora do componente global",
    include: ["modules/*/ui/**/*.tsx", "components/**/*.tsx"],
    exclude: ["components/archived/**"],
    violates: has(/["'>]\s*(Categoria\s+)?[Aa]rquivad[oa]\s*["'<]/),
  },
  {
    rule: "DIR-FE-017",
    id: "date-fns-in-ui",
    description: "`date-fns` ou `Intl.` direto em views/components de módulo",
    include: ["modules/*/ui/{views,components}/**/*.{ts,tsx}"],
    violates: has(/from\s+["']date-fns|\bIntl\./),
  },
  {
    rule: "DIR-FE-018",
    id: "client-viewport",
    description: "Detecção de viewport no cliente (`useIsMobile`/`useMediaQuery`) em UI de módulo",
    include: [UI],
    violates: has(/\buse(IsMobile|MediaQuery)\(/),
  },
  {
    rule: "DIR-FE-020",
    id: "deep-cross-module-ui",
    description: "Import profundo de `ui/` de outro módulo (use a fachada `@/modules/<m>/ui`)",
    include: [UI],
    violates: hasDeepCrossModuleUiImport,
  },
  {
    rule: "DIR-FE-023",
    id: "list-item-row",
    description: "Linha de lista com `@/components/list-item` (use `MobileListRow` de `@/components/mobile-list`)",
    include: [UI],
    violates: has(/from\s+["']@\/components\/list-item["']/),
  },
  {
    rule: "DIR-FE-023",
    id: "row-without-map",
    description: "Componente com `<MobileListRow` sem o comentário `Linha × painel` (mapa da DIR-UX-012)",
    include: [UI],
    violates: (file) => /<MobileListRow\b/.test(file.content) && !/Linha × painel/.test(file.content),
  },
  {
    rule: "DIR-FE-023",
    id: "actions-drawer-in-module",
    description: "`ActionsDrawer` em UI de módulo (gaveta de item é `EntityDrawer` + `DrawerHeader`)",
    include: [UI],
    violates: has(/from\s+["']@\/components\/actions\/drawer["']/),
  },
];

export const checkKey = (c: Pick<CodeCheck, "rule" | "id">): string => `${c.rule}/${c.id}`;
