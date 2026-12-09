import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildAllowlist, evaluateRatchet, isClean, type Allowlist } from "./ratchet";

const checks = ["R-1/a", "R-2/b"];

describe("evaluateRatchet", () => {
  it("passa quando as ocorrências batem com a allowlist", () => {
    const allowlist: Allowlist = { "R-1/a": { reason: "legado", refs: ["x.ts"] } };
    const report = evaluateRatchet(checks, [{ check: "R-1/a", ref: "x.ts" }], allowlist);

    assert.equal(isClean(report), true);
  });

  it("acusa ocorrência nova fora da allowlist", () => {
    const report = evaluateRatchet(checks, [{ check: "R-2/b", ref: "novo.ts" }], {});

    assert.deepEqual(report.newFindings, [{ check: "R-2/b", ref: "novo.ts" }]);
    assert.equal(isClean(report), false);
  });

  it("acusa item da allowlist que não ocorre mais (catraca)", () => {
    const allowlist: Allowlist = { "R-1/a": { reason: "legado", refs: ["x.ts", "y.ts"] } };
    const report = evaluateRatchet(checks, [{ check: "R-1/a", ref: "x.ts" }], allowlist);

    assert.deepEqual(report.staleRefs, [{ check: "R-1/a", ref: "y.ts" }]);
    assert.equal(isClean(report), false);
  });

  it("acusa chave da allowlist sem checagem", () => {
    const allowlist: Allowlist = { "R-9/z": { reason: "?", refs: [] } };
    const report = evaluateRatchet(checks, [], allowlist);

    assert.deepEqual(report.unknownChecks, ["R-9/z"]);
  });

  it("ignora ocorrências de checagem pulada e informa o motivo", () => {
    const allowlist: Allowlist = { "R-1/a": { reason: "BUG-003", skip: true } };
    const report = evaluateRatchet(checks, [{ check: "R-1/a", ref: "x.ts" }], allowlist);

    assert.equal(isClean(report), true);
    assert.deepEqual(report.skipped, [{ check: "R-1/a", reason: "BUG-003" }]);
  });
});

describe("buildAllowlist", () => {
  it("lista as ocorrências atuais, mantém motivo e skip anteriores e omite checagens limpas", () => {
    const previous: Allowlist = {
      "R-1/a": { reason: "motivo antigo", refs: ["velho.ts"] },
      "R-2/b": { reason: "BUG-003", skip: true },
    };
    const result = buildAllowlist(
      ["R-1/a", "R-2/b", "R-3/c"],
      [
        { check: "R-1/a", ref: "b.ts" },
        { check: "R-1/a", ref: "a.ts" },
        { check: "R-1/a", ref: "a.ts" },
      ],
      previous,
      "legado",
    );

    assert.deepEqual(result, {
      "R-1/a": { reason: "motivo antigo", refs: ["a.ts", "b.ts"] },
      "R-2/b": { reason: "BUG-003", skip: true },
    });
  });
});
