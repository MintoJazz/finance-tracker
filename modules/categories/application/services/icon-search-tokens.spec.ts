import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { normalizeIconSearchTerm, splitIconSearchTokens } from "./icon-search-tokens";

describe("normalizeIconSearchTerm", () => {
  it("remove acentos, baixa a caixa e troca pontuação por espaço", () => {
    assert.equal(normalizeIconSearchTerm("  Alimentação!  "), "alimentacao");
    assert.equal(normalizeIconSearchTerm("Café & Pão"), "cafe   pao");
  });

  it("retorna vazio quando só há pontuação", () => {
    assert.equal(normalizeIconSearchTerm("!!!"), "");
  });
});

describe("splitIconSearchTokens", () => {
  it("gera o termo colado e as palavras com 2+ caracteres, sem repetir", () => {
    assert.deepEqual(splitIconSearchTokens(["shopping cart", "Cart", "a"]), [
      "shoppingcart",
      "shopping",
      "cart",
      "a",
    ]);
  });

  it("separa por hífen e ignora termos vazios", () => {
    assert.deepEqual(splitIconSearchTokens(["e-mail", "  "]), ["e-mail", "mail"]);
  });
});
