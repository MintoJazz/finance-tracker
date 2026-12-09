import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CODE_CHECKS,
  checkKey,
  hasDeepCrossModuleUiImport,
  hasRawErrorMessageFailure,
  isWriteUseCase,
  moduleOf,
} from "./checks";

const file = (path: string, content: string) => ({ path, content });
const ctx = { exists: () => false };
const check = (key: string) => {
  const found = CODE_CHECKS.find((c) => checkKey(c) === key);
  assert.ok(found, `checagem ${key} não existe`);
  return found;
};

describe("moduleOf", () => {
  it("extrai o módulo de modules/<m>/", () => {
    assert.equal(moduleOf("modules/cards/ui/x.ts"), "cards");
    assert.equal(moduleOf("components/x.tsx"), null);
  });
});

describe("hasDeepCrossModuleUiImport", () => {
  it("acusa import profundo de ui/ de outro módulo", () => {
    const f = file("modules/cards/ui/a.ts", `import { X } from "@/modules/agreements/ui/hooks/use-x";`);
    assert.equal(hasDeepCrossModuleUiImport(f), true);
  });

  it("aceita a fachada, o próprio módulo e camadas fora de ui/", () => {
    const f = file(
      "modules/cards/ui/a.ts",
      [
        `import { X } from "@/modules/agreements/ui";`,
        `import { Y } from "@/modules/cards/ui/components/y";`,
        `import type { Z } from "@/modules/agreements/models/z";`,
      ].join("\n"),
    );
    assert.equal(hasDeepCrossModuleUiImport(f), false);
  });
});

describe("hasRawErrorMessageFailure", () => {
  it("acusa failure com error.message em várias linhas", () => {
    const f = file("x.use-case.ts", "} catch (error) {\n  return failure(\n    error instanceof Error\n      ? error.message\n      : \"x\"\n  );");
    assert.equal(hasRawErrorMessageFailure(f), true);
  });

  it("aceita mensagem de DomainError e de objetos que não são exceção", () => {
    const domain = file("x.use-case.ts", "if (err instanceof CategoryDomainError) {\n  return failure(err.message);\n}");
    const validation = file("x.use-case.ts", "return failure(validation.error.message);");
    assert.equal(hasRawErrorMessageFailure(domain), false);
    assert.equal(hasRawErrorMessageFailure(validation), false);
  });
});

describe("isWriteUseCase", () => {
  it("trata get-/list- como leitura", () => {
    assert.equal(isWriteUseCase("modules/a/application/use-cases/get-x.use-case.ts"), false);
    assert.equal(isWriteUseCase("modules/a/application/use-cases/list-x.use-case.ts"), false);
    assert.equal(isWriteUseCase("modules/a/application/use-cases/archive-x.use-case.ts"), true);
  });
});

describe("checagens por regex", () => {
  it("DIR-FE-008/action-without-session exige getSession em action com 'use server'", () => {
    const c = check("DIR-FE-008/action-without-session");
    assert.equal(c.violates(file("a.action.ts", `"use server";\nexport async function a() {}`), ctx), true);
    assert.equal(c.violates(file("a.action.ts", `"use server";\nawait SessionHandler.getSession();`), ctx), false);
  });

  it("DIR-FE-011/throw-result-error pega throw de result.error", () => {
    const c = check("DIR-FE-011/throw-result-error");
    assert.equal(c.violates(file("h.ts", "throw new Error(result.error);"), ctx), true);
    assert.equal(c.violates(file("h.ts", "throw new Error(\"x\");"), ctx), false);
  });

  it("DIR-ARQ-006/use-case-implicit-return exige tipo de retorno em execute", () => {
    const c = check("DIR-ARQ-006/use-case-implicit-return");
    assert.equal(c.violates(file("x.use-case.ts", "async execute(input: In) {"), ctx), true);
    assert.equal(c.violates(file("x.use-case.ts", "async execute(input: In): Promise<Result<X>> {"), ctx), false);
  });

  it("DIR-ARQ-011/raw-sql-outside-repositories ignora menção em comentário", () => {
    const c = check("DIR-ARQ-011/raw-sql-outside-repositories");
    assert.equal(c.violates(file("x.ts", "// colunas do $queryRaw chegam em UTC"), ctx), false);
    assert.equal(c.violates(file("x.ts", "await prisma.$queryRaw`SELECT 1`"), ctx), true);
  });

  it("DIR-FE-009/revalidate-layout aceita \"layout\" só com justificativa na linha anterior", () => {
    const c = check("DIR-FE-009/revalidate-layout");
    const bare = `revalidatePath("/wallets", "layout");`;
    const justified = `// revalidate-layout: troca de espaço muda todas as telas.\nrevalidatePath("/", "layout");`;
    const emptyReason = `// revalidate-layout:\nrevalidatePath("/", "layout");`;
    assert.equal(c.violates(file("a.action.ts", bare), ctx), true);
    assert.equal(c.violates(file("a.action.ts", justified), ctx), false);
    assert.equal(c.violates(file("a.action.ts", emptyReason), ctx), true);
  });

  it("DIR-ARQ-009/early-return-in-queries-spec pega return; sozinho e inline", () => {
    const c = check("DIR-ARQ-009/early-return-in-queries-spec");
    assert.equal(c.violates(file("a.queries.spec.ts", "if (!row) return;"), ctx), true);
    assert.equal(c.violates(file("a.queries.spec.ts", "if (!row) {\n  return;\n}"), ctx), true);
    assert.equal(c.violates(file("a.queries.spec.ts", "return rows;"), ctx), false);
  });

  it("DIR-FE-016/archived-literal pega rótulo inline em string e JSX", () => {
    const c = check("DIR-FE-016/archived-literal");
    assert.equal(c.violates(file("a.tsx", "<Badge>Arquivada</Badge>"), ctx), true);
    assert.equal(c.violates(file("a.tsx", `label: "Arquivado"`), ctx), true);
    assert.equal(c.violates(file("a.tsx", "const isArquivada = true"), ctx), false);
  });
});
