import { describe, expect, it } from "vitest";
import { DomainError } from "@/lib/domain-error";
import { buildAttachmentKey, UPLOAD_MAX_SIZE, validateUploadRequest } from "./upload-rules";

describe("validateUploadRequest", () => {
  it("aceita imagem dentro do limite, inclusive no limite exato", () => {
    expect(() => validateUploadRequest("image/png", 1)).not.toThrow();
    expect(() => validateUploadRequest("image/webp", UPLOAD_MAX_SIZE)).not.toThrow();
  });

  it("rejeita formato não aceito", () => {
    expect(() => validateUploadRequest("application/pdf", 10)).toThrow(new DomainError("Tipo de arquivo não permitido"));
  });

  it("rejeita tamanho acima do limite", () => {
    expect(() => validateUploadRequest("image/png", 5 * 1024 * 1024 + 1)).toThrow(
      new DomainError("Tamanho do arquivo excede o limite permitido"),
    );
  });
});

describe("buildAttachmentKey", () => {
  it("fica sob quem enviou, com a extensão do formato", () => {
    expect(buildAttachmentKey(7, "abc", "image/jpeg")).toBe("parties/7/abc.jpg");
  });
});
