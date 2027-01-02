import { describe, expect, it } from "vitest";
import { DomainError } from "@/lib/domain-error";
import { assertStoredObjectMatches, chunk, resolveConfirmation, staleThreshold, unusedThreshold } from "./attachment-rules";

describe("resolveConfirmation", () => {
  it("pendente do dono confirma; já confirmado é idempotente", () => {
    expect(resolveConfirmation({ ownerPartyId: 7, status: "PENDING" }, 7)).toBe("CONFIRM");
    expect(resolveConfirmation({ ownerPartyId: 7, status: "CONFIRMED" }, 7)).toBe("ALREADY_CONFIRMED");
  });

  it("outro party não confirma, nem anexo já confirmado", () => {
    expect(() => resolveConfirmation({ ownerPartyId: 7, status: "CONFIRMED" }, 8)).toThrow(
      new DomainError("Sem permissão para confirmar este anexo"),
    );
  });
});

describe("assertStoredObjectMatches", () => {
  const attachment = { size: 100, mimeType: "image/png" };

  it("passa quando tamanho e tipo batem", () => {
    expect(() => assertStoredObjectMatches(attachment, { size: 100, mimeType: "image/png" })).not.toThrow();
  });

  it("aponta a divergência de tamanho antes da de tipo", () => {
    expect(() => assertStoredObjectMatches(attachment, { size: 1, mimeType: "image/jpeg" })).toThrow(
      new DomainError("Tamanho do arquivo diverge do registro"),
    );
    expect(() => assertStoredObjectMatches(attachment, { size: 100, mimeType: "image/jpeg" })).toThrow(
      new DomainError("Tipo do arquivo diverge do registro"),
    );
  });
});

describe("staleThreshold", () => {
  it("é uma hora antes de agora", () => {
    expect(staleThreshold(new Date("2026-03-01T12:00:00Z"))).toEqual(new Date("2026-03-01T11:00:00Z"));
  });
});

describe("unusedThreshold", () => {
  it("é um dia antes de agora", () => {
    expect(unusedThreshold(new Date("2026-03-02T12:00:00Z"))).toEqual(new Date("2026-03-01T12:00:00Z"));
  });
});

describe("chunk", () => {
  it("divide em lotes e mantém o resto", () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunk([], 2)).toEqual([]);
  });
});
