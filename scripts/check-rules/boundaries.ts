/**
 * Checagens de `domain/` e `features/`: fronteiras entre camadas, aplicação, transporte e testes.
 * Regras em `.agents/rules/`.
 */
import { importsOf, type ImportRef } from "./imports";
import {
  has,
  hasRawErrorMessageFailure,
  isWriteUseCase,
  SPECS_AND_STORIES,
  type CodeCheck,
  type SourceFile,
} from "./shared";

const DOMAIN = "domain/**/*.{ts,tsx}";
const FEATURES = "features/**/*.{ts,tsx}";
const USE_CASES = "features/*/use-cases/**/*.ts";
const ACTIONS = "features/*/actions/**/*.ts";
const PAGES = "app/**/{page,layout}.tsx";

const INFRA = /^domain\/[^/]+\/infra(\/|$)/;
const CORE = /^domain\/[^/]+\/core(\/|$)/;
const FEATURE_USE_CASES = /^features\/[^/]+\/use-cases(\/|$)/;
const FEATURE_ACTIONS = /^features\/[^/]+\/actions(\/|$)/;
const FACTORY = /^features\/([^/]+)\/factory$/;
const PRISMA = /^(@prisma\/|prisma\/generated|lib\/server\/prisma$)/;
const SERVER = /^lib\/server(\/|$)/;
const UI_BLOCKS = /^(features\/[^/]+|domain\/[^/]+\/ui)\/blocks(\/|$)/;
const UI_VIEW = /^(features\/[^/]+|domain\/[^/]+\/ui)\/views?(\/|$)/;
const FEATURE_HOOKS = /^features\/[^/]+\/hooks(\/|$)/;

/**
 * Domínios base (`DEC-025`, `DEC-029`): o que cada um expõe aos outros. A ordem da lista impede
 * ciclo: um base só importa base que vem antes dele.
 */
const BASE_ORDER = ["agreements", "categories", "movements"];
const BASE_DOMAINS: Record<string, { exposed: RegExp; instances?: RegExp }> = {
  agreements: { exposed: /^domain\/agreements\/(models|core)(\/|$)/ },
  categories: {
    exposed: /^domain\/categories\/core(\/|$)/,
    instances: /^domain\/categories\/infra\/instances$/,
  },
  movements: { exposed: /(?!)/, instances: /^domain\/movements\/infra\/instances$/ },
};

/** O ponto que junta a anfitriã da operação com as extensões (`DEC-030`). */
const OPERATION_COMPOSER = "app/(private)/@modal/(.)operations/new/wizard.tsx";

const imports = (predicate: (ref: ImportRef, file: SourceFile) => boolean) => (file: SourceFile) =>
  importsOf(file).some((ref) => predicate(ref, file));

const importsAny = (...targets: RegExp[]) => imports(({ target }) => targets.some((re) => re.test(target)));

const featureOf = (filePath: string) => /^features\/([^/]+)\//.exec(filePath)?.[1];

export const BOUNDARY_CHECKS: CodeCheck[] = [
  // ---------------------------------------------------------------- Fronteiras
  {
    rule: "DIR-ARQ-018",
    id: "domain-imports-feature",
    description: "`domain/` importa `features/`",
    include: [DOMAIN],
    violates: importsAny(/^features\//),
  },
  {
    rule: "DIR-ARQ-018",
    id: "feature-imports-infra",
    description: "Só `features/*/factory.ts` importa `domain/*/infra`",
    include: [FEATURES],
    exclude: ["features/*/factory.ts", ...SPECS_AND_STORIES],
    violates: importsAny(INFRA),
  },
  {
    rule: "DIR-ARQ-018",
    id: "cross-domain-import",
    description:
      "Um domínio só importa outro com `import type` de `models/`, ou de um domínio base (`DEC-025`, `DEC-029`); base não importa quem o usa",
    include: [DOMAIN],
    violates: imports(({ target, typeOnly }, file) => {
      const other = /^domain\/([^/]+)/.exec(target)?.[1];
      const own = file.path.split("/")[1];
      if (!other || other === own) return false;
      // Domínio do topo (`DEC-030`): `operations` importa `models` e `core` de qualquer domínio, e
      // nenhum domínio o importa, nem com `import type`.
      if (other === "operations") return true;
      if (own === "operations") return !/^domain\/[^/]+\/(models|core)(\/|$)/.test(target);
      // Domínios base: só o que a tabela BASE_DOMAINS expõe, e só de um base de ordem menor (sem ciclo).
      const base = BASE_DOMAINS[other];
      if (base) {
        const ownRank = BASE_ORDER.indexOf(own);
        const isInstances = /^domain\/[^/]+\/infra\/instances\.ts$/.test(file.path);
        if (base.exposed.test(target) || (isInstances && base.instances?.test(target))) {
          return ownRank !== -1 && ownRank <= BASE_ORDER.indexOf(other);
        }
      }
      if (BASE_ORDER.includes(own)) return true;
      // DEC-022: `ui/references/` é a pasta pública de um domínio para a UI dos outros
      if (/^domain\/[^/]+\/ui\//.test(file.path) && /^domain\/[^/]+\/ui\/references(\/|$)/.test(target)) return false;
      return !(typeOnly && /^domain\/[^/]+\/models(\/|$)/.test(target));
    }),
  },
  {
    rule: "DIR-ARQ-024",
    id: "instances-cross-domain",
    description: "`instances.ts` de um domínio importa a infra de outro que não é base (`DEC-029`)",
    include: ["domain/*/infra/instances.ts"],
    violates: imports(({ target }, file) => {
      const other = /^domain\/([^/]+)\/infra(\/|$)/.exec(target)?.[1];
      if (!other || other === file.path.split("/")[1]) return false;
      return !BASE_DOMAINS[other]?.instances?.test(target);
    }),
  },
  {
    rule: "DIR-ARQ-024",
    id: "lib-server-domain",
    description: "`lib/server/` importa `domain/*/infra`",
    include: ["lib/server/**/*.ts"],
    violates: importsAny(INFRA),
  },
  {
    rule: "DIR-APP-004",
    id: "factory-imports-prisma-client",
    description: "`factory.ts` importa o cliente `lib/server/prisma` (a transação vem de `makeRunInTransaction`)",
    include: ["features/*/factory.ts"],
    violates: importsAny(/^lib\/server\/prisma$/),
  },
  {
    rule: "DIR-APP-001",
    id: "use-case-imports-infra",
    description: "Use case importa `domain/*/infra` (nem `import type`)",
    include: [USE_CASES],
    exclude: SPECS_AND_STORIES,
    violates: importsAny(INFRA),
  },
  {
    rule: "DIR-APP-004",
    id: "use-case-imports-prisma",
    description: "Use case importa o Prisma",
    include: [USE_CASES],
    exclude: SPECS_AND_STORIES,
    violates: importsAny(PRISMA),
  },
  {
    rule: "DIR-APP-005",
    id: "factory-without-server-only",
    description: "`factory.ts` sem `import \"server-only\"` na primeira linha",
    include: ["features/*/factory.ts"],
    violates: (f) => !/^import\s+["']server-only["'];?[ \t]*\r?(\n|$)/.test(f.content),
  },
  {
    rule: "DIR-ARQ-021",
    id: "client-imports-server",
    description: "Arquivo `\"use client\"` importa `lib/server`",
    include: ["{app,components,hooks,domain,features}/**/*.{ts,tsx}"],
    violates: (f) => /^\s*["']use client["']/.test(f.content) && importsAny(SERVER)(f),
  },
  {
    rule: "DIR-ARQ-022",
    id: "domain-ui-imports-server",
    description: "`domain/*/ui` importa infra, use case, factory ou `lib/server`",
    include: ["domain/*/ui/**/*.{ts,tsx}"],
    violates: importsAny(INFRA, FEATURE_USE_CASES, FACTORY, SERVER),
  },
  {
    rule: "DIR-INFRA-003",
    id: "instance-outside-instances",
    description: "`new *Repository`/`new *Queries` fora de `domain/*/infra/instances.ts`",
    include: [DOMAIN, FEATURES],
    exclude: ["domain/*/infra/instances.ts", ...SPECS_AND_STORIES],
    violates: has(/\bnew\s+\w*(Repository|Queries)\s*\(/),
  },
  {
    rule: "DIR-TRP-001",
    id: "action-imports-internals",
    description: "Action importa use case, infra, core ou a factory de outra feature",
    include: [ACTIONS],
    exclude: SPECS_AND_STORIES,
    violates: imports(({ target }, file) => {
      const factory = FACTORY.exec(target)?.[1];
      if (factory) return factory !== featureOf(file.path);
      return [FEATURE_USE_CASES, INFRA, CORE].some((re) => re.test(target));
    }),
  },
  {
    rule: "DIR-TRP-001",
    id: "page-imports-internals",
    description: "Page/layout importa use case, infra, core ou Server Action de feature",
    include: [PAGES],
    violates: importsAny(FEATURE_USE_CASES, FEATURE_ACTIONS, INFRA, CORE),
  },
  {
    rule: "DIR-FE-028",
    id: "cross-feature-import",
    description:
      "Feature importa outra (só `factory.ts` → `factory.ts` e `{view,blocks,hooks,commands}` → `actions/`)",
    include: [FEATURES],
    violates: imports(({ target }, file) => {
      const other = /^features\/([^/]+)/.exec(target)?.[1];
      if (!other || other === featureOf(file.path)) return false;
      if (/^features\/[^/]+\/factory\.ts$/.test(file.path) && FACTORY.test(target)) return false;
      // DEC-015: a tela chama a Server Action pública de uma operação só de confirmação.
      const fromScreen = /^features\/[^/]+\/(view|blocks|hooks|commands)\//.test(file.path);
      return !(fromScreen && /^features\/[^/]+\/actions\//.test(target));
    }),
  },
  {
    rule: "DIR-FE-028",
    id: "operation-extension-import",
    description: "Só o `wizard.tsx` da rota da operação importa uma extensão (`features/operation-*`), e a extensão não importa a anfitriã (`DEC-030`)",
    include: ["app/**/*.{ts,tsx}", FEATURES],
    violates: imports(({ target }, file) => {
      const own = featureOf(file.path);
      const extension = /^features\/(operation-[^/]+)/.exec(target)?.[1];
      if (extension) return extension !== own && file.path !== OPERATION_COMPOSER;
      return !!own?.startsWith("operation-") && /^features\/record-operation(\/|$)/.test(target);
    }),
  },
  {
    rule: "DIR-ARQ-018",
    id: "intent-imports-intent",
    description: "A regra de uma intenção importa a de outra (elas só se conhecem por `requires`, `excludes` e `implies`; `DEC-030`)",
    include: ["domain/operations/core/intents/*.ts"],
    exclude: ["domain/operations/core/intents/index.ts", ...SPECS_AND_STORIES],
    violates: importsAny(/^domain\/operations\/core\/intents(\/(?!intent\.types$)|$)/),
  },
  {
    rule: "DIR-ARQ-017",
    id: "new-file-in-modules",
    description: "Arquivo em `modules/` (a pasta saiu com a migração de `operations`)",
    include: ["modules/**"],
    violates: () => true,
  },

  // ---------------------------------------------------------------- Core e infra
  {
    rule: "DIR-CORE-001",
    id: "framework-in-models",
    description: "`domain/*/models` importa Prisma ou Next",
    include: ["domain/*/models/**/*.ts"],
    violates: importsAny(PRISMA, /^next(\/|$)/),
  },
  {
    rule: "DIR-CORE-003",
    id: "impure-core",
    description: "`domain/*/core` com `async`, `new Date()` ou import de infra",
    include: ["domain/*/core/**/*.ts"],
    exclude: SPECS_AND_STORIES,
    violates: (f) => /\basync\b|\bnew\s+Date\(\s*\)/.test(f.content) || importsAny(INFRA, PRISMA, SERVER)(f),
  },
  {
    rule: "DIR-INFRA-001",
    id: "write-in-queries",
    description: "Escrita em `*.queries.ts`",
    include: ["domain/*/infra/**/*.queries.ts"],
    violates: has(/\.(create|createMany|update|updateMany|delete|deleteMany|upsert)\(/),
  },
  {
    rule: "DIR-INFRA-002",
    id: "prototype-method",
    description: "Método de protótipo em repositório ou queries (use class field)",
    include: ["domain/*/infra/**/*.{repository,queries}.ts"],
    violates: has(/^[ \t]*(?:(?:public|private|protected)[ \t]+)?async[ \t]+\w+[ \t]*[(<]/m),
  },

  // ---------------------------------------------------------------- Aplicação e transporte
  {
    rule: "DIR-APP-002",
    id: "failure-raw-error-message",
    description: "Use case devolve `failure(<erro>.message)` fora de `instanceof *DomainError`",
    include: [USE_CASES],
    exclude: SPECS_AND_STORIES,
    violates: hasRawErrorMessageFailure,
  },
  {
    rule: "DIR-APP-002",
    id: "use-case-implicit-return",
    description: "Função de execução do use case sem tipo de retorno explícito",
    include: [USE_CASES],
    exclude: SPECS_AND_STORIES,
    violates: has(/return\s+(?:async\s*)?\([^)]*\)\s*=>/),
  },
  {
    rule: "DIR-APP-003",
    id: "manual-access-boilerplate",
    description: "`try/catch` ou `console.warn` manual em use case (use `runWithSpaceAccess`)",
    include: [USE_CASES],
    exclude: SPECS_AND_STORIES,
    violates: has(/\btry\s*{|console\.warn\(/),
  },
  {
    rule: "DIR-TRP-002",
    id: "action-without-session",
    description: "Server Action sem `getSession`",
    include: [ACTIONS],
    exclude: ["features/{login,signup,logout,auth-code,reset-password}/actions/**", ...SPECS_AND_STORIES],
    violates: (f) => /["']use server["']/.test(f.content) && !/getSession\(/.test(f.content),
  },
  {
    rule: "DIR-TRP-002",
    id: "action-try-catch",
    description: "Server Action com `try/catch` local",
    include: [ACTIONS],
    violates: has(/\btry\s*{/),
  },
  {
    rule: "DIR-TRP-002",
    id: "action-parse",
    description: "Server Action usa `.parse()` em vez de `safeParse`",
    include: [ACTIONS],
    violates: has(/\.parse\(/),
  },
  {
    rule: "DIR-TRP-002",
    id: "action-error-message",
    description: "Server Action expõe `<erro>.message`",
    include: [ACTIONS],
    violates: has(/\b(error|err|e)\.message\b/),
  },

  // ---------------------------------------------------------------- UI e testes
  {
    rule: "DIR-FE-025",
    id: "views-folder",
    description: "Pasta `views/` na feature, ou subpasta de `view/` que não é `desktop/` nem `mobile/`",
    include: ["features/*/views/**", "features/*/view/**"],
    violates: (f) => /^features\/[^/]+\/(views\/|view\/(?!(desktop|mobile)\/)[^/]+\/)/.test(f.path),
  },
  {
    rule: "DIR-FE-025",
    id: "layer-direction",
    description: "`components/` importa `blocks/` ou `view/`, ou `blocks/` importa `view/`",
    include: ["{features/*,domain/*/ui}/{components,blocks}/**/*.{ts,tsx}", "domain/*/ui/references/**/*.{ts,tsx}"],
    exclude: SPECS_AND_STORIES,
    violates: imports(({ target }, file) => {
      const isComponent = /^(features\/[^/]+\/components|domain\/[^/]+\/ui\/(components|references))\//.test(file.path);
      return UI_VIEW.test(target) || (isComponent && UI_BLOCKS.test(target));
    }),
  },
  {
    rule: "DIR-FE-026",
    id: "component-with-data",
    description: "`components/` importa Server Action, hook de feature ou `lib/server`",
    include: ["{features/*,domain/*/ui}/components/**/*.{ts,tsx}", "domain/*/ui/references/**/*.{ts,tsx}"],
    exclude: SPECS_AND_STORIES,
    violates: importsAny(FEATURE_ACTIONS, FEATURE_HOOKS, SERVER),
  },
  {
    rule: "DIR-FE-029",
    id: "view-shared-ts",
    description: "`shared.ts` em `view/` (lógica comum vai para hooks/)",
    include: ["features/*/view/**/shared.ts"],
    violates: () => true,
  },
  {
    rule: "DIR-FE-032",
    id: "state-in-view",
    description: "`useState`/`useReducer` na view (estado de interface mora no block)",
    include: ["features/*/view/**/*.tsx"],
    exclude: SPECS_AND_STORIES,
    violates: has(/\b(useState|useReducer)\b/),
  },
  {
    rule: "DIR-FE-031",
    id: "global-imports-domain",
    description: "`components/` ou `hooks/` globais importam `domain/` ou `features/`",
    include: ["components/**/*.{ts,tsx}", "hooks/**/*.{ts,tsx}"],
    violates: importsAny(/^(domain|features)\//),
  },
  {
    rule: "DIR-TEST-001",
    id: "infra-in-unit-spec",
    description: "Spec unitário importa o Prisma ou usa `node:test`",
    include: ["{domain,features}/**/*.spec.{ts,tsx}"],
    exclude: ["**/*.integration.spec.ts", "**/*.queries.spec.ts"],
    violates: importsAny(PRISMA, /^node:test$/),
  },
  {
    rule: "DIR-TEST-002",
    id: "write-use-case-without-spec",
    description: "Use case de escrita sem `.spec.ts` irmão",
    include: ["features/*/use-cases/*.use-case.ts"],
    violates: (f, ctx) => isWriteUseCase(f.path) && !ctx.exists(f.path.replace(/\.ts$/, ".spec.ts")),
  },
  {
    rule: "DIR-TEST-002",
    id: "core-without-spec",
    description: "Regra em `domain/*/core` sem `.spec.ts` irmão",
    include: ["domain/*/core/**/*.ts"],
    exclude: ["**/*.spec.ts", "**/*.types.ts"],
    violates: (f, ctx) => !ctx.exists(f.path.replace(/\.ts$/, ".spec.ts")),
  },
  {
    rule: "DIR-TEST-003",
    id: "early-return-in-integration-spec",
    description: "Spec de integração com `return;` precoce (passa sem asserção)",
    include: ["domain/**/*.queries.spec.ts", "{domain,features}/**/*.integration.spec.ts"],
    violates: has(/\breturn;/),
  },
];
