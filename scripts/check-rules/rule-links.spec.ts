import { test } from "node:test";
import assert from "node:assert/strict";
import { checkRuleLinks } from "./rule-links";

const dom = (by: string) =>
  `### [DIR-DOM-001] Fato\n\n- **Implementada por:** ${by}\n- **Status:** confirmada\n`;
const db = (imp: string) => `### [DIR-DB-001] Regra\n\n- **Status:** confirmada\n- **Implementa:** ${imp}\n`;

test("vínculo nos dois sentidos passa", () => {
  const errors = checkRuleLinks([
    { name: "domain.md", content: dom("`DIR-DB-001`") },
    { name: "db.md", content: db("`DIR-DOM-001`") },
  ]);
  assert.deepEqual(errors, []);
});

test("falta a volta em Implementada por", () => {
  const errors = checkRuleLinks([
    { name: "domain.md", content: dom("—") },
    { name: "db.md", content: db("`DIR-DOM-001`") },
  ]);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /não lista DIR-DB-001/);
});

test("falta Implementa na regra de implementação", () => {
  const errors = checkRuleLinks([
    { name: "domain.md", content: dom("`DIR-DB-001`") },
    { name: "db.md", content: db("—") },
  ]);
  assert.equal(errors.length, 1);
  assert.match(errors[0], /não diz "Implementa: DIR-DOM-001"/);
});

test("ID inexistente", () => {
  const errors = checkRuleLinks([{ name: "domain.md", content: dom("`DIR-DB-999`") }]);
  assert.match(errors[0], /DIR-DB-999, que não existe/);
});

test("Implementa ignora IDs que não são DOM/UX (ex.: exceções citadas)", () => {
  const errors = checkRuleLinks([
    { name: "domain.md", content: dom("`DIR-DB-001`") },
    { name: "db.md", content: db("`DIR-DOM-001` (exceção: `DIR-DB-048`)") },
  ]);
  assert.deepEqual(errors, []);
});
