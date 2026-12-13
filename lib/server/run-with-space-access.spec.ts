import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DomainError } from "@/lib/domain-error";
import { success } from "@/types/result.types";
import { runWithSpaceAccess } from "./run-with-space-access";

const session = { partyId: 7, contextId: 3 };
const options = { useCase: "ArchiveWallet", permission: "canManage", deniedMessage: "Sem permissão." };
const allowed = async () => ({ canManage: true });

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

describe("runWithSpaceAccess", () => {
  it("executa o trabalho quando há permissão, consultando o espaço da sessão", async () => {
    const find = vi.fn(allowed);

    const result = await runWithSpaceAccess(session, options, find, async () => success(1));

    expect(result).toEqual(success(1));
    expect(find).toHaveBeenCalledWith(3, 7);
  });

  it.each([
    ["sem vínculo ativo", null],
    ["sem a permissão", { canManage: false }],
  ])("nega e registra quando %s", async (_, access) => {
    const work = vi.fn(async () => success(1));

    const result = await runWithSpaceAccess(session, options, async () => access, work);

    expect(result).toEqual({ success: false, error: "Sem permissão." });
    expect(work).not.toHaveBeenCalled();
    expect(console.warn).toHaveBeenCalledWith(expect.stringMatching(/\[ArchiveWallet\].*partyId=7, contextId=3/));
  });

  it("devolve a mensagem de um DomainError", async () => {
    const result = await runWithSpaceAccess(session, options, allowed, async () => {
      throw new DomainError("Carteira arquivada.");
    });

    expect(result).toEqual({ success: false, error: "Carteira arquivada." });
  });

  it("esconde o erro inesperado, inclusive o da consulta de acesso", async () => {
    const result = await runWithSpaceAccess(
      session,
      options,
      async () => {
        throw new Error("connection refused");
      },
      async () => success(1),
    );

    expect(result).toEqual({ success: false, error: "Ocorreu um erro interno. Tente novamente mais tarde." });
    expect(console.error).toHaveBeenCalled();
  });
});
