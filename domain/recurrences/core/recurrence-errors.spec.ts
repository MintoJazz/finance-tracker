import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { DomainError } from "@/lib/domain-error";
import { RecurrenceDomainError } from "./recurrence-errors";

describe("RecurrenceDomainError", () => {
    it("é erro de regra: a mensagem chega ao usuário", () => {
        const error = new RecurrenceDomainError("Recorrência não encontrada.");
        assert.ok(error instanceof DomainError);
        assert.equal(error.message, "Recorrência não encontrada.");
    });
});
