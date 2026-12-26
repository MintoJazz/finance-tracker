import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CODE_CHECKS,
  checkKey,
  hasRawErrorMessageFailure,
  isWriteUseCase,
} from "./checks";

const file = (path: string, content: string) => ({ path, content });
const ctx = { exists: () => false };
const check = (key: string) => {
  const found = CODE_CHECKS.find((c) => checkKey(c) === key);
  assert.ok(found, `checagem ${key} não existe`);
  return found;
};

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
    assert.equal(isWriteUseCase("features/a/use-cases/get-x.use-case.ts"), false);
    assert.equal(isWriteUseCase("features/a/use-cases/list-x.use-case.ts"), false);
    assert.equal(isWriteUseCase("features/a/use-cases/archive-x.use-case.ts"), true);
  });
});

describe("checagens por regex", () => {
  it("DIR-FE-011/throw-result-error pega throw de result.error", () => {
    const c = check("DIR-FE-011/throw-result-error");
    assert.equal(c.violates(file("h.ts", "throw new Error(result.error);"), ctx), true);
    assert.equal(c.violates(file("h.ts", "throw new Error(\"x\");"), ctx), false);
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

  it("DIR-FE-016/archived-literal pega rótulo inline em string e JSX", () => {
    const c = check("DIR-FE-016/archived-literal");
    assert.equal(c.violates(file("a.tsx", "<Badge>Arquivada</Badge>"), ctx), true);
    assert.equal(c.violates(file("a.tsx", `label: "Arquivado"`), ctx), true);
    assert.equal(c.violates(file("a.tsx", "const isArquivada = true"), ctx), false);
  });
});
