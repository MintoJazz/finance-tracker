import { afterEach, describe, expect, it, vi } from "vitest";
import { isCronAuthorized } from "./cron-auth";

const request = (authorization?: string) =>
  new Request("http://localhost/api/cron", { headers: authorization ? { authorization } : {} });

afterEach(() => vi.unstubAllEnvs());

describe("isCronAuthorized", () => {
  it.each([undefined, ""])("sem CRON_SECRET (%s), recusa toda chamada", (secret) => {
    vi.stubEnv("CRON_SECRET", secret);
    expect(isCronAuthorized(request())).toBe(false);
    expect(isCronAuthorized(request("Bearer "))).toBe(false);
    expect(isCronAuthorized(request("Bearer undefined"))).toBe(false);
  });

  it("com CRON_SECRET, só aceita o valor exato", () => {
    vi.stubEnv("CRON_SECRET", "segredo");
    expect(isCronAuthorized(request("Bearer segredo"))).toBe(true);
    expect(isCronAuthorized(request("Bearer outro"))).toBe(false);
    expect(isCronAuthorized(request("segredo"))).toBe(false);
    expect(isCronAuthorized(request())).toBe(false);
  });
});
