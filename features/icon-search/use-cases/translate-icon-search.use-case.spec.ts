import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { makeTranslateIconSearch } from "./translate-icon-search.use-case";

function makeUseCase(translate: (term: string) => Promise<string[] | null>) {
  const calls: string[] = [];
  const cache = new Map<string, string[]>();
  const search = makeTranslateIconSearch({
    cache,
    translate: async (term) => {
      calls.push(term);
      return translate(term);
    },
  });
  return { search, calls, cache };
}

describe("makeTranslateIconSearch", () => {
  it("retorna lista vazia sem chamar o tradutor quando o termo é vazio", async () => {
    const { search, calls } = makeUseCase(async () => ["x"]);

    const result = await search("  !! ");

    assert.deepEqual(result, { success: true, data: [] });
    assert.equal(calls.length, 0);
  });

  it("junta o termo original e a tradução em tokens", async () => {
    const { search, calls } = makeUseCase(async () => ["Shopping Cart"]);

    const result = await search(" Carrinho ");

    assert.equal(result.success, true);
    assert.deepEqual(result.success && result.data, [
      "carrinho",
      "shoppingcart",
      "shopping",
      "cart",
    ]);
    assert.deepEqual(calls, ["Carrinho"]);
  });

  it("usa o cache na segunda busca do mesmo termo normalizado", async () => {
    const { search, calls } = makeUseCase(async () => ["food"]);

    await search("Alimentação");
    const second = await search("alimentacao");

    assert.equal(calls.length, 1);
    assert.deepEqual(second.success && second.data, ["alimentacao", "food"]);
  });

  it("em falha do tradutor devolve o termo original e não guarda no cache", async () => {
    const { search, cache } = makeUseCase(async () => null);

    const result = await search("Saúde");

    assert.deepEqual(result, { success: true, data: ["saude"] });
    assert.equal(cache.size, 0);
  });
});
