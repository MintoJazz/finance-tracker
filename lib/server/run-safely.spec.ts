import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DomainError } from "@/lib/domain-error";
import { success } from "@/types/result.types";
import { runSafely } from "./run-safely";

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe("runSafely", () => {
  it("devolve o resultado do trabalho", async () => {
    expect(await runSafely("X", async () => success(1))).toEqual(success(1));
  });

  it("devolve a mensagem de um DomainError, sem registrar", async () => {
    const result = await runSafely("X", async () => {
      throw new DomainError("Regra violada.");
    });

    expect(result).toEqual({ success: false, error: "Regra violada." });
    expect(console.error).not.toHaveBeenCalled();
  });

  it("esconde o erro inesperado e o registra com o nome do use case", async () => {
    const result = await runSafely("Upload", async () => {
      throw new Error("s3 fora do ar");
    });

    expect(result).toEqual({ success: false, error: "Ocorreu um erro interno. Tente novamente mais tarde." });
    expect(console.error).toHaveBeenCalledWith("[Upload] Falha inesperada:", expect.any(Error));
  });
});
