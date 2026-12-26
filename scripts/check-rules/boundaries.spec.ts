import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { BOUNDARY_CHECKS } from "./boundaries";
import { importsOf } from "./imports";
import { checkKey } from "./checks";
import { matchesGlob } from "../lib/glob";

const none = { exists: () => false };

/** A checagem acusa o arquivo (respeitando include/exclude, como o script faz). */
function flags(key: string, path: string, content = ""): boolean {
  const check = BOUNDARY_CHECKS.find((c) => checkKey(c) === key);
  assert.ok(check, `checagem ${key} não existe`);
  const matches = (globs: string[]) => globs.some((g) => matchesGlob(path, g));
  return matches(check.include) && !matches(check.exclude ?? []) && check.violates({ path, content }, none);
}

const from = (specifier: string) => `import { x } from "${specifier}";`;
const typeFrom = (specifier: string) => `import type { X } from "${specifier}";`;

describe("importsOf", () => {
  it("resolve alias, relativo, multilinha, efeito colateral e dinâmico", () => {
    const content = [
      `import {\n  a,\n  b,\n} from "@/lib/a";`,
      typeFrom("../models/b"),
      `import "server-only";`,
      `export * from "./c";`,
      `const d = await import("@/lib/d");`,
    ].join("\n");

    const targets = importsOf({ path: "domain/w/core/x.ts", content }).map((r) => [r.target, r.typeOnly]);
    assert.deepEqual(targets.sort(), [
      ["domain/w/core/c", false],
      ["domain/w/models/b", true],
      ["lib/a", false],
      ["lib/d", false],
      ["server-only", false],
    ]);
  });
});

describe("fronteiras do código novo", () => {
  const cases: [key: string, path: string, content: string, expected: boolean][] = [
    ["DIR-ARQ-018/domain-imports-feature", "domain/w/core/a.ts", from("@/features/x/factory"), true],
    ["DIR-ARQ-018/feature-imports-infra", "features/x/actions/a.ts", from("@/domain/w/infra/instances"), true],
    ["DIR-APP-004/factory-imports-prisma-client", "features/x/factory.ts", from("@/lib/server/prisma"), true],
    ["DIR-APP-004/factory-imports-prisma-client", "features/x/factory.ts", from("@/lib/server/run-in-transaction"), false],
    ["DIR-ARQ-018/feature-imports-infra", "features/x/factory.ts", from("@/domain/w/infra/instances"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/core/a.ts", typeFrom("@/domain/c/models/c"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/core/a.ts", from("@/domain/c/models/c"), true],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/infra/a.ts", typeFrom("../../c/infra/instances"), true],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/core/a.ts", from("../models/w"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/ui/a.tsx", from("@/domain/c/ui/references/r"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/core/a.ts", from("@/domain/c/ui/references/r"), true],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/ui/a.tsx", from("@/domain/c/ui/components/x"), true],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/core/a.ts", from("@/domain/agreements/core/l"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/infra/a.ts", from("@/domain/agreements/models/m"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/infra/a.ts", from("@/domain/agreements/infra/instances"), true],
    ["DIR-ARQ-018/cross-domain-import", "domain/agreements/core/a.ts", typeFrom("@/domain/w/models/m"), true],
    // DEC-029: movements e categories também são base
    ["DIR-ARQ-018/cross-domain-import", "domain/w/infra/instances.ts", from("@/domain/movements/infra/instances"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/infra/instances.ts", from("@/domain/categories/infra/instances"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/infra/instances.ts", from("@/domain/categories/core/subcategory-option"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/infra/repositories/r.ts", from("@/domain/movements/infra/instances"), true],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/infra/instances.ts", from("@/domain/movements/infra/repositories/r"), true],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/core/a.ts", from("@/domain/categories/core/subcategory-option"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/core/a.ts", from("@/domain/movements/core/x"), true],
    ["DIR-ARQ-018/cross-domain-import", "domain/movements/infra/instances.ts", from("@/domain/categories/infra/instances"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/movements/infra/instances.ts", from("@/domain/agreements/core/l"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/categories/infra/instances.ts", from("@/domain/movements/infra/instances"), true],
    ["DIR-ARQ-018/cross-domain-import", "domain/categories/core/a.ts", from("@/domain/wallets/core/a"), true],
    ["DIR-ARQ-018/cross-domain-import", "domain/movements/infra/a.ts", from("@/domain/cards/infra/instances"), true],
    ["DIR-ARQ-018/cross-domain-import", "domain/agreements/core/a.ts", from("@/domain/categories/core/a"), true],
    ["DIR-FE-025/layer-direction", "domain/w/ui/references/a.tsx", from("@/domain/w/ui/blocks/b"), true],
    ["DIR-FE-026/component-with-data", "domain/w/ui/references/a.tsx", from("@/features/x/actions/a"), true],
    ["DIR-ARQ-024/instances-cross-domain", "domain/w/infra/instances.ts", from("@/domain/m/infra/instances"), true],
    ["DIR-ARQ-024/instances-cross-domain", "domain/w/infra/instances.ts", from("@/domain/movements/infra/instances"), false],
    ["DIR-ARQ-024/instances-cross-domain", "domain/w/infra/instances.ts", from("@/domain/categories/infra/instances"), false],
    ["DIR-ARQ-024/instances-cross-domain", "domain/w/infra/instances.ts", from("@/domain/movements/infra/repositories/r"), true],
    ["DIR-ARQ-024/instances-cross-domain", "domain/w/infra/instances.ts", from("@/domain/agreements/infra/instances"), true],
    ["DIR-ARQ-024/instances-cross-domain", "domain/w/infra/instances.ts", from("./repositories/w-prisma.queries"), false],
    ["DIR-ARQ-024/instances-cross-domain", "domain/w/infra/instances.ts", from("@/lib/server/db-client"), false],
    ["DIR-ARQ-024/lib-server-domain", "lib/server/ledger/a.ts", from("@/domain/m/infra/instances"), true],
    ["DIR-ARQ-024/lib-server-domain", "lib/server/a.ts", from("@/lib/server/prisma"), false],
    ["DIR-APP-001/use-case-imports-infra", "features/x/use-cases/a.use-case.ts", typeFrom("@/domain/w/infra/instances"), true],
    ["DIR-APP-004/use-case-imports-prisma", "features/x/use-cases/a.use-case.ts", typeFrom("@/prisma/generated/prisma/client"), true],
    ["DIR-APP-005/factory-without-server-only", "features/x/factory.ts", `import "server-only";\n`, false],
    ["DIR-APP-005/factory-without-server-only", "features/x/factory.ts", from("@/lib/a"), true],
    ["DIR-ARQ-021/client-imports-server", "features/x/view/desktop/index.tsx", `"use client";\n${from("@/lib/server/session")}`, true],
    ["DIR-ARQ-022/domain-ui-imports-server", "domain/w/ui/a.tsx", from("@/features/x/factory"), true],
    ["DIR-ARQ-022/domain-ui-imports-server", "domain/w/ui/a.tsx", from("@/domain/w/models/w"), false],
    ["DIR-INFRA-003/instance-outside-instances", "features/x/factory.ts", "new WalletPrismaRepository()", true],
    ["DIR-INFRA-003/instance-outside-instances", "domain/w/infra/instances.ts", "new WalletPrismaQueries()", false],
    ["DIR-TRP-001/action-imports-internals", "features/x/actions/a.ts", from("@/features/x/factory"), false],
    ["DIR-TRP-001/action-imports-internals", "features/x/actions/a.ts", from("@/features/y/factory"), true],
    ["DIR-TRP-001/action-imports-internals", "features/x/actions/a.ts", from("../use-cases/a.use-case"), true],
    ["DIR-TRP-001/page-imports-internals", "app/(private)/w/page.tsx", from("@/features/x/actions/a"), true],
    ["DIR-TRP-001/page-imports-internals", "app/(private)/w/page.tsx", from("@/features/x/factory"), false],
    ["DIR-FE-028/cross-feature-import", "features/x/view/desktop/index.tsx", from("@/features/y/view"), true],
    ["DIR-FE-028/cross-feature-import", "features/x/view/desktop/index.tsx", from("@/features/y/actions/archive-y.action"), false],
    ["DIR-FE-028/cross-feature-import", "features/x/factory.ts", from("@/features/y/factory"), false],
    ["DIR-FE-028/cross-feature-import", "features/x/factory.ts", from("@/features/y/use-cases/b"), true],
    ["DIR-FE-028/cross-feature-import", "features/x/hooks/a.ts", from("@/features/y/actions/archive-y.action"), false],
    ["DIR-FE-028/cross-feature-import", "features/x/commands/list.ts", from("@/features/y/actions/archive-y.action"), false],
    ["DIR-FE-028/cross-feature-import", "features/x/components/a.tsx", from("@/features/y/actions/archive-y.action"), true],
    ["DIR-FE-028/cross-feature-import", "features/x/actions/a.ts", from("@/features/y/actions/b"), true],
    // DEC-030: operations é o domínio do topo, e as extensões só se juntam no wizard.tsx da rota
    ["DIR-ARQ-018/cross-domain-import", "domain/operations/core/a.ts", from("@/domain/cycles/core/x"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/operations/core/a.ts", from("@/domain/cycles/infra/instances"), true],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/core/a.ts", typeFrom("@/domain/operations/models/m"), true],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/ui/a.tsx", from("@/domain/operations/ui/href"), true],
    ["DIR-FE-028/operation-extension-import", "app/(private)/@modal/(.)operations/new/wizard.tsx", from("@/features/operation-x/view"), false],
    ["DIR-FE-028/operation-extension-import", "app/(private)/@modal/(.)operations/new/page.tsx", from("@/features/operation-x/view"), true],
    ["DIR-FE-028/operation-extension-import", "features/record-operation/view/desktop/index.tsx", from("@/features/operation-x/view"), true],
    ["DIR-FE-028/operation-extension-import", "features/operation-x/blocks/a.tsx", from("@/features/operation-y/blocks/b"), true],
    ["DIR-FE-028/operation-extension-import", "features/operation-x/blocks/a.tsx", typeFrom("@/features/record-operation/hooks/h"), true],
    ["DIR-FE-028/operation-extension-import", "features/operation-x/blocks/a.tsx", from("@/features/operation-x/factory"), false],
    ["DIR-ARQ-018/intent-imports-intent", "domain/operations/core/intents/a.intent.ts", from("./b.intent"), true],
    ["DIR-ARQ-018/intent-imports-intent", "domain/operations/core/intents/a.intent.ts", typeFrom("./intent.types"), false],
    ["DIR-ARQ-018/intent-imports-intent", "domain/operations/core/intents/index.ts", from("./b.intent"), false],
    ["DIR-ARQ-017/new-file-in-modules", "modules/wallets/models/a.ts", "", true],
    ["DIR-CORE-001/framework-in-models", "domain/w/models/a.ts", from("next/cache"), true],
    ["DIR-CORE-003/impure-core", "domain/w/core/a.ts", "const now = new Date();", true],
    ["DIR-CORE-003/impure-core", "domain/w/core/a.ts", "const d = new Date(value);", false],
    ["DIR-INFRA-001/write-in-queries", "domain/w/infra/repositories/w-prisma.queries.ts", "this.db.wallet.update({})", true],
    ["DIR-INFRA-002/prototype-method", "domain/w/infra/repositories/w-prisma.queries.ts", "  async find(id: number) {}", true],
    ["DIR-INFRA-002/prototype-method", "domain/w/infra/repositories/w-prisma.queries.ts", "  find = async (id: number) => {};", false],
    ["DIR-APP-002/use-case-implicit-return", "features/x/use-cases/a.use-case.ts", "return async (s: Session) => {", true],
    ["DIR-APP-002/use-case-implicit-return", "features/x/use-cases/a.use-case.ts", "return (s: Session): Promise<Result<void>> =>", false],
    ["DIR-APP-003/manual-access-boilerplate", "features/x/use-cases/a.use-case.ts", "try {", true],
    ["DIR-TRP-002/action-without-session", "features/x/actions/a.ts", `"use server";`, true],
    ["DIR-FE-031/global-imports-domain", "components/a.tsx", from("@/domain/w/models/w"), true],
    ["DIR-FE-025/views-folder", "features/x/views/a/index.ts", "", true],
    ["DIR-FE-025/views-folder", "features/x/view/a/index.ts", "", true],
    ["DIR-FE-025/views-folder", "features/x/view/index.ts", "", false],
    ["DIR-FE-025/views-folder", "features/x/view/desktop/index.tsx", "", false],
    ["DIR-FE-025/views-folder", "features/x/view/mobile/hook.ts", "", false],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/core/a.ts", from("@/domain/agreements/core/l"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/infra/a.ts", from("@/domain/agreements/models/m"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/infra/a.ts", from("@/domain/agreements/infra/instances"), true],
    ["DIR-ARQ-018/cross-domain-import", "domain/agreements/core/a.ts", typeFrom("@/domain/w/models/m"), true],
    ["DIR-FE-025/layer-direction", "features/x/components/a.tsx", from("@/features/x/blocks/b"), true],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/core/a.ts", from("@/domain/agreements/core/l"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/infra/a.ts", from("@/domain/agreements/models/m"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/infra/a.ts", from("@/domain/agreements/infra/instances"), true],
    ["DIR-ARQ-018/cross-domain-import", "domain/agreements/core/a.ts", typeFrom("@/domain/w/models/m"), true],
    ["DIR-FE-025/layer-direction", "features/x/components/a.tsx", from("../view/types"), true],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/core/a.ts", from("@/domain/agreements/core/l"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/infra/a.ts", from("@/domain/agreements/models/m"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/infra/a.ts", from("@/domain/agreements/infra/instances"), true],
    ["DIR-ARQ-018/cross-domain-import", "domain/agreements/core/a.ts", typeFrom("@/domain/w/models/m"), true],
    ["DIR-FE-025/layer-direction", "features/x/blocks/a/desktop.tsx", typeFrom("@/features/x/view/types"), true],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/core/a.ts", from("@/domain/agreements/core/l"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/infra/a.ts", from("@/domain/agreements/models/m"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/infra/a.ts", from("@/domain/agreements/infra/instances"), true],
    ["DIR-ARQ-018/cross-domain-import", "domain/agreements/core/a.ts", typeFrom("@/domain/w/models/m"), true],
    ["DIR-FE-025/layer-direction", "features/x/blocks/a/desktop.tsx", from("@/features/x/components/b"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/core/a.ts", from("@/domain/agreements/core/l"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/infra/a.ts", from("@/domain/agreements/models/m"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/infra/a.ts", from("@/domain/agreements/infra/instances"), true],
    ["DIR-ARQ-018/cross-domain-import", "domain/agreements/core/a.ts", typeFrom("@/domain/w/models/m"), true],
    ["DIR-FE-025/layer-direction", "domain/w/ui/components/a.tsx", from("@/domain/w/ui/blocks/b"), true],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/core/a.ts", from("@/domain/agreements/core/l"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/infra/a.ts", from("@/domain/agreements/models/m"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/infra/a.ts", from("@/domain/agreements/infra/instances"), true],
    ["DIR-ARQ-018/cross-domain-import", "domain/agreements/core/a.ts", typeFrom("@/domain/w/models/m"), true],
    ["DIR-FE-025/layer-direction", "domain/w/ui/blocks/a.tsx", from("@/features/x/view"), true],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/core/a.ts", from("@/domain/agreements/core/l"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/infra/a.ts", from("@/domain/agreements/models/m"), false],
    ["DIR-ARQ-018/cross-domain-import", "domain/w/infra/a.ts", from("@/domain/agreements/infra/instances"), true],
    ["DIR-ARQ-018/cross-domain-import", "domain/agreements/core/a.ts", typeFrom("@/domain/w/models/m"), true],
    ["DIR-FE-025/layer-direction", "domain/w/ui/blocks/a.tsx", from("@/domain/w/ui/components/b"), false],
    ["DIR-FE-026/component-with-data", "features/x/components/a.tsx", from("@/features/x/actions/a"), true],
    ["DIR-FE-026/component-with-data", "features/x/components/a.tsx", from("../hooks/use-x"), true],
    ["DIR-FE-026/component-with-data", "domain/w/ui/components/a.tsx", from("@/lib/server/session"), true],
    ["DIR-FE-026/component-with-data", "features/x/components/a.tsx", from("@/hooks/use-mounted"), false],
    ["DIR-FE-026/component-with-data", "features/x/blocks/a.tsx", from("@/features/x/hooks/use-x"), false],
    ["DIR-FE-029/view-shared-ts", "features/x/view/shared.ts", "", true],
    ["DIR-FE-029/view-shared-ts", "features/x/view/desktop/shared.ts", "", true],
    ["DIR-FE-032/state-in-view", "features/x/view/mobile/index.tsx", "const [a, b] = useState(null);", true],
    ["DIR-FE-032/state-in-view", "features/x/view/desktop/index.tsx", "useReducer(r, s)", true],
    ["DIR-FE-032/state-in-view", "features/x/blocks/a/mobile.tsx", "const [a, b] = useState(null);", false],
    ["DIR-TEST-001/infra-in-unit-spec", "features/x/use-cases/a.use-case.spec.ts", from("node:test"), true],
    ["DIR-TEST-002/write-use-case-without-spec", "features/x/use-cases/archive-w.use-case.ts", "", true],
    ["DIR-TEST-002/write-use-case-without-spec", "features/x/use-cases/list-w.use-case.ts", "", false],
    ["DIR-TEST-002/core-without-spec", "domain/w/core/a.ts", "", true],
    ["DIR-TEST-003/early-return-in-integration-spec", "domain/w/infra/w.queries.spec.ts", "return;", true],
  ];

  for (const [key, path, content, expected] of cases) {
    it(`${key} ${expected ? "acusa" : "aceita"} ${path}: ${content.split("\n").at(-1)}`, () => {
      assert.equal(flags(key, path, content), expected);
    });
  }
});
