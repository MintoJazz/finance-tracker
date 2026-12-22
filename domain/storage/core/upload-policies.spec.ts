import { describe, expect, it } from "vitest";
import { DomainError } from "@/lib/domain-error";
import { buildAttachmentKey, UPLOAD_POLICIES, validateUploadRequest } from "./upload-policies";

const session = { partyId: 7, contextId: 3 };
const ID = "5b1c1b0e-6a0f-4c1e-9d1b-0a5d2f7c9a11";

describe("validateUploadRequest", () => {
  it("aceita tipo permitido dentro do limite, inclusive no limite exato", () => {
    expect(() => validateUploadRequest("AVATAR", "image/png", 1)).not.toThrow();
    expect(() => validateUploadRequest("AVATAR", "image/webp", UPLOAD_POLICIES.AVATAR.maxSize)).not.toThrow();
    expect(() => validateUploadRequest("ENTRY_RECEIPT", "application/pdf", 10 * 1024 * 1024)).not.toThrow();
  });

  it("rejeita tipo fora da política da finalidade", () => {
    expect(() => validateUploadRequest("AVATAR", "application/pdf", 10)).toThrow(new DomainError("Tipo de arquivo não permitido"));
  });

  it("rejeita tamanho acima do limite", () => {
    expect(() => validateUploadRequest("AVATAR", "image/png", 5 * 1024 * 1024 + 1)).toThrow(
      new DomainError("Tamanho do arquivo excede o limite permitido"),
    );
  });
});

describe("buildAttachmentKey", () => {
  it("avatar fica sob o party; comprovante, sob o contexto", () => {
    expect(buildAttachmentKey("AVATAR", session, ID, "image/jpeg")).toBe(`parties/7/avatar/${ID}.jpg`);
    expect(buildAttachmentKey("ENTRY_RECEIPT", session, ID, "application/pdf")).toBe(`contexts/3/receipts/${ID}.pdf`);
  });
});

describe("UPLOAD_POLICIES", () => {
  it("comprovante exige permissão de gerenciar no espaço", () => {
    expect(UPLOAD_POLICIES.ENTRY_RECEIPT).toMatchObject({ requiresContextAccess: true, requiredPermission: "canManageBalances" });
    expect(UPLOAD_POLICIES.AVATAR.requiresContextAccess).toBe(false);
  });
});
