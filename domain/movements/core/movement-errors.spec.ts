import { describe, expect, it } from "vitest";
import { DomainError } from "@/lib/domain-error";
import { MovementDomainError } from "./movement-errors";

describe("MovementDomainError", () => {
    it("é um erro de domínio com código, e a mensagem vai ao usuário", () => {
        const error = new MovementDomainError("Mensagem", "CODE");
        expect(error).toBeInstanceOf(DomainError);
        expect(error.code).toBe("CODE");
        expect(error.message).toBe("Mensagem");
    });
});
