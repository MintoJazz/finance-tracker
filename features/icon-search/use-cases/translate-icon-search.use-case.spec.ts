import assert from "node:assert/strict";
import { describe, it, mock } from "node:test";
import type { IIconTranslator } from "../interfaces/icon-translator.interface";
import { TranslateIconSearchUseCase } from "./translate-icon-search.use-case";

function makeUseCase(translate: IIconTranslator["translate"]) {
  const calls: string[] = [];
  const translator: IIconTranslator = {
    translate: async (term) => {
      calls.push(term);
      return translate(term);
    },
  };
  const cache = new Map<string, string[]>();
  return { useCase: new TranslateIconSearchUseCase(translator, cache), calls, cache };
}

describe("TranslateIconSearchUseCase", () => {
  it("retorna lista vazia sem chamar o tradutor quando o termo é vazio", async () => {
    const { useCase, calls } = makeUseCase(async () => ["x"]);

    const result = await useCase.execute({ query: "  !! " });

    assert.deepEqual(result, { success: true, data: [] });
    assert.equal(calls.length, 0);
  });

  it("junta o termo original e a tradução em tokens", async () => {
    const { useCase, calls } = makeUseCase(async () => ["Shopping Cart"]);

    const result = await useCase.execute({ query: " Carrinho " });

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
    const { useCase, calls } = makeUseCase(async () => ["food"]);

    await useCase.execute({ query: "Alimentação" });
    const second = await useCase.execute({ query: "alimentacao" });

    assert.equal(calls.length, 1);
    assert.deepEqual(second.success && second.data, ["alimentacao", "food"]);
  });

  it("em falha do tradutor devolve o termo original, loga e não guarda no cache", async () => {
    const consoleError = mock.method(console, "error", () => {});
    try {
      const { useCase, cache } = makeUseCase(async () => {
        throw new Error("timeout");
      });

      const result = await useCase.execute({ query: "Saúde" });

      assert.deepEqual(result, { success: true, data: ["saude"] });
      assert.equal(cache.size, 0);
      assert.equal(consoleError.mock.callCount(), 1);
    } finally {
      consoleError.mock.restore();
    }
  });
});
