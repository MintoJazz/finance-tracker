import { afterEach, describe, expect, it, vi } from "vitest";
import { GoogleIconTranslator } from "./google-icon-translator";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("GoogleIconTranslator", () => {
  it("junta a tradução direta e os sinônimos", async () => {
    const payload = [[["shopping cart", "carrinho"]], [["noun", ["trolley"]]]];
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify(payload)));

    expect(await new GoogleIconTranslator().translate("carrinho")).toEqual(["shopping cart", "trolley"]);
  });

  it("em falha devolve null e registra o erro", async () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", async () => new Response("", { status: 500 }));

    expect(await new GoogleIconTranslator().translate("saúde")).toBeNull();
    expect(consoleError).toHaveBeenCalledTimes(1);
  });
});
