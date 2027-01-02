import { afterEach, describe, expect, it, vi } from "vitest";
import { getClientIp } from "./client-ip";

const from = (value?: string) => getClientIp(new Headers(value ? { "x-forwarded-for": value } : {}));

afterEach(() => vi.unstubAllEnvs());

describe("getClientIp", () => {
  it("ignora o que o cliente escreveu no começo da lista", () => {
    vi.stubEnv("TRUSTED_PROXY_HOPS", "1");
    expect(from("1.1.1.1, 203.0.113.7")).toBe("203.0.113.7");
  });

  it("com dois proxies, usa o penúltimo", () => {
    vi.stubEnv("TRUSTED_PROXY_HOPS", "2");
    expect(from("1.1.1.1, 203.0.113.7, 10.0.0.1")).toBe("203.0.113.7");
  });

  it("sem cabeçalho, com lista curta ou sem proxy confiável, não inventa endereço", () => {
    vi.stubEnv("TRUSTED_PROXY_HOPS", "2");
    expect(from()).toBeNull();
    expect(from("203.0.113.7")).toBeNull();
    vi.stubEnv("TRUSTED_PROXY_HOPS", "0");
    expect(from("203.0.113.7")).toBeNull();
  });
});
