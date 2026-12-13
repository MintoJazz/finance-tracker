import { describe, expect, it } from "vitest";
import { resolveSpaceAccess } from "./space-access";

describe("resolveSpaceAccess", () => {
  it.each([
    ["OWNER", true, true],
    ["ADMIN", true, true],
    ["MEMBER", true, false],
    ["DEPENDENT", false, false],
  ] as const)("membro ativo %s: ver=%s, gerenciar=%s", (role, canViewBalances, canManageBalances) => {
    expect(resolveSpaceAccess({ role, status: "ACTIVE" })).toEqual({ canViewBalances, canManageBalances });
  });

  it.each(["PENDING", "REMOVED"] as const)("não dá acesso a membro %s, mesmo dono", (status) => {
    expect(resolveSpaceAccess({ role: "OWNER", status })).toBeNull();
  });

  it("não dá acesso a quem não tem vínculo", () => {
    expect(resolveSpaceAccess(null)).toBeNull();
  });
});
