import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { failure, success } from "@/types/result.types";
import { runWithFeedback, UNEXPECTED_ERROR_DESCRIPTION, UNEXPECTED_ERROR_TITLE } from "./result-feedback";

const messages = { successTitle: "Arquivado", successDescription: "Pronto.", errorTitle: "Erro ao arquivar" };

describe("runWithFeedback", () => {
  it("em sucesso devolve ok, os dados e toast de sucesso", async () => {
    const outcome = await runWithFeedback(async () => success({ id: 1 }), messages);

    assert.deepEqual(outcome, {
      ok: true,
      data: { id: 1 },
      feedback: { type: "success", title: "Arquivado", description: "Pronto." },
    });
  });

  it("em falha de domínio mostra result.error com prioridade alta, sem lançar", async () => {
    const outcome = await runWithFeedback(async () => failure("Conta já arquivada"), messages);

    assert.deepEqual(outcome, {
      ok: false,
      feedback: { type: "error", title: "Erro ao arquivar", description: "Conta já arquivada", priority: "high" },
    });
  });

  it("em exceção loga e mostra mensagem genérica, sem vazar error.message", async () => {
    const logged: unknown[] = [];
    const outcome = await runWithFeedback(
      async () => {
        throw new Error("ECONNRESET at 10.0.0.1");
      },
      messages,
      (_msg, error) => logged.push(error),
    );

    assert.equal(outcome.ok, false);
    assert.equal(outcome.feedback.title, UNEXPECTED_ERROR_TITLE);
    assert.equal(outcome.feedback.description, UNEXPECTED_ERROR_DESCRIPTION);
    assert.equal(logged.length, 1);
  });
});
