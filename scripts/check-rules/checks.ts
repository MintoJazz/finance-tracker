/**
 * Checagens estáticas das regras de `.agents/rules/` (arquitetura e frontend).
 * Cada checagem devolve os arquivos que violam; a catraca (`scripts/lib/ratchet.ts`) compara
 * com `allowlist.json`. Granularidade por arquivo: um arquivo legado listado pode ser
 * corrigido aos poucos, mas arquivo novo com violação falha.
 *
 * São heurísticas de texto: pegam o padrão óbvio e deixam o resto para revisão.
 */
import { BOUNDARY_CHECKS } from "./boundaries";
import { has, SPECS_AND_STORIES, type CodeCheck, type SourceFile } from "./shared";

export { hasRawErrorMessageFailure, isWriteUseCase } from "./shared";
export type { CheckContext, CodeCheck, SourceFile } from "./shared";

const UI = "{domain/*/ui,features/*/{view,blocks,components,hooks,commands}}/**/*.{ts,tsx}";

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

export const CODE_CHECKS: CodeCheck[] = [
  // ---------------------------------------------------------------- Arquitetura
  {
    rule: "DIR-ARQ-002",
    id: "format-date-deprecated",
    description: "Importa `formatDate` (deprecado); use `formatCivilDate`/`formatInstant`",
    include: ["{app,components,hooks,lib,domain,features}/**/*.{ts,tsx}"],
    exclude: ["lib/formatters.ts", ...SPECS_AND_STORIES],
    violates: has(/import\s*(type\s*)?{[^}]*\bformatDate\b[^}]*}\s*from\s*["']@\/lib\/formatters["']/),
  },
  {
    rule: "DIR-ARQ-011",
    id: "raw-sql-outside-repositories",
    description: "`$queryRaw`/`$executeRaw` fora de `infra/repositories/`",
    include: ["{app,components,hooks,lib,domain,features}/**/*.{ts,tsx}"],
    exclude: ["domain/*/infra/repositories/**", ...SPECS_AND_STORIES],
    violates: has(/\$(queryRaw|executeRaw)(Unsafe)?\s*[`(<]/),
  },
  {
    rule: "DIR-ARQ-012",
    id: "mock-import",
    description: "Código de produção importa de `infra/mock/`",
    include: ["{app,components,hooks,lib,domain,features}/**/*.{ts,tsx}"],
    exclude: ["**/infra/mock/**", ...SPECS_AND_STORIES],
    violates: has(/from\s+["'][^"']*\/infra\/mock\/[^"']*["']/),
  },

  // ---------------------------------------------------------------- Frontend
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
    description: "`setTimeout` em UI/hook de feature ou hook global fora de `useRouteModal`",
    include: [UI, "hooks/*.ts"],
    exclude: ["hooks/use-route-modal.ts", "hooks/use-debounce.ts"],
    violates: has(/\bsetTimeout\(/),
  },
  {
    rule: "DIR-FE-004",
    id: "modal-slot-in-subroute",
    description: "Slot `@modal` declarado em subrota em vez da raiz da rota",
    include: ["app/(private)/*/*/@modal/**/*.tsx"],
    violates: () => true,
  },
  {
    rule: "DIR-FE-009",
    id: "revalidate-layout",
    description:
      "`revalidatePath(..., \"layout\")` sem justificativa `// revalidate-layout: <motivo>` na linha anterior",
    include: ["features/*/actions/**/*.ts"],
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
    include: ["{domain/*/ui,features}/**/*.tsx", "components/**/*.tsx"],
    exclude: ["components/archived/**"],
    violates: has(/["'>]\s*(Categoria\s+)?[Aa]rquivad[oa]\s*["'<]/),
  },
  {
    rule: "DIR-FE-017",
    id: "date-fns-in-ui",
    description: "`date-fns` ou `Intl.` direto em views/components",
    include: ["{domain/*/ui,features/*}/{view,blocks,components}/**/*.{ts,tsx}"],
    violates: has(/from\s+["']date-fns|\bIntl\./),
  },
  {
    rule: "DIR-FE-018",
    id: "client-viewport",
    description: "Detecção de viewport no cliente (`useIsMobile`/`useMediaQuery`) em UI",
    include: [UI],
    violates: has(/\buse(IsMobile|MediaQuery)\(/),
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
    description: "`ActionsDrawer` em UI (gaveta de item é `EntityDrawer` + `DrawerHeader`)",
    include: [UI],
    violates: has(/from\s+["']@\/components\/actions\/drawer["']/),
  },
  ...BOUNDARY_CHECKS,
];

export const checkKey = (c: Pick<CodeCheck, "rule" | "id">): string => `${c.rule}/${c.id}`;
