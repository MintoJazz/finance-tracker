import { afterEach, describe, expect, it, vi } from "vitest";
import { decryptToken, encryptToken } from "./jwt";
import { getSessionSecret } from "./session-secret";

const STRONG = "x".repeat(32);

afterEach(() => vi.unstubAllEnvs());

describe("getSessionSecret", () => {
  it.each([
    ["ausente", undefined],
    ["vazia", ""],
    ["curta", "x".repeat(31)],
    ["a antiga chave padrão", "chave-secreta-temporaria-para-desenvolvimento-local"],
  ])("recusa a chave %s", (_case, value) => {
    vi.stubEnv("JWT_SECRET", value);
    expect(() => getSessionSecret()).toThrow("JWT_SECRET");
  });

  it("assina e lê a sessão com uma chave forte, e recusa token de outra chave", async () => {
    vi.stubEnv("JWT_SECRET", STRONG);
    const token = await encryptToken({ partyId: 1, contextId: 2, version: 0 });
    expect(await decryptToken(token)).toEqual({ partyId: 1, contextId: 2, version: 0 });

    vi.stubEnv("JWT_SECRET", "y".repeat(32));
    expect(await decryptToken(token)).toBeNull();
  });
});
