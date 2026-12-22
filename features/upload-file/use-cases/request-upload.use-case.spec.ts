import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CreatePendingAttachment } from "@/domain/storage/models/attachment.schema";
import { makeRequestUpload } from "./request-upload.use-case";

const session = { partyId: 7, contextId: 3 };
const INTERNAL = "Ocorreu um erro interno. Tente novamente mais tarde.";
const png = { name: "a.png", mimeType: "image/png", size: 1000, purpose: "AVATAR" as const };
const pdf = { name: "r.pdf", mimeType: "application/pdf", size: 1000, purpose: "ENTRY_RECEIPT" as const };

type Access = "manage" | "view-only" | "not-member";
const findSpaceAccess = (access: Access, calls: unknown[] = []) => async (...args: unknown[]) => {
    calls.push(args);
    return access === "not-member" ? null : { canViewBalances: true, canManageBalances: access === "manage" };
};

beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
});

function setup({ access = "manage" as Access, createFails = false } = {}) {
    const created: CreatePendingAttachment[] = [];
    const uploadParams: unknown[] = [];
    const accessCalls: unknown[] = [];
    const requestUpload = makeRequestUpload({
        findSpaceAccess: findSpaceAccess(access, accessCalls),
        createPending: async (data) => {
            if (createFails) throw new Error("conexão recusada");
            created.push(data);
        },
        createUploadUrl: async (params) => {
            uploadParams.push(params);
            return "https://s3.test/put";
        },
    });
    return { requestUpload, created, uploadParams, accessCalls };
}

describe("requestUpload", () => {
    it("avatar: grava pendente sem contexto, na chave do party, e devolve a URL, sem consultar o espaço", async () => {
        const { requestUpload, created, uploadParams, accessCalls } = setup();

        const result = await requestUpload(session, png);

        if (!result.success) throw new Error(result.error);
        expect(result.data.uploadUrl).toBe("https://s3.test/put");
        expect(created).toEqual([
            {
                id: result.data.attachmentId,
                key: `parties/7/avatar/${result.data.attachmentId}.png`,
                purpose: "AVATAR",
                mimeType: "image/png",
                size: 1000,
                ownerPartyId: 7,
                contextId: null,
            },
        ]);
        expect(uploadParams).toEqual([{ key: created[0].key, mimeType: "image/png", size: 1000, expiresInSec: 300 }]);
        expect(accessCalls).toEqual([]);
    });

    it("rejeita tipo não permitido e tamanho acima do limite, sem gravar", async () => {
        const { requestUpload, created } = setup();

        expect(await requestUpload(session, { ...png, mimeType: "application/pdf" })).toEqual({
            success: false,
            error: "Tipo de arquivo não permitido",
        });
        expect(await requestUpload(session, { ...png, size: 5 * 1024 * 1024 + 1 })).toEqual({
            success: false,
            error: "Tamanho do arquivo excede o limite permitido",
        });
        expect(created).toEqual([]);
    });

    it("comprovante: com permissão de gerenciar, grava com o contexto", async () => {
        const { requestUpload, created, accessCalls } = setup({ access: "manage" });

        const result = await requestUpload(session, pdf);

        if (!result.success) throw new Error(result.error);
        expect(created[0]).toMatchObject({
            key: `contexts/3/receipts/${result.data.attachmentId}.pdf`,
            contextId: 3,
            ownerPartyId: 7,
        });
        expect(accessCalls).toEqual([[3, 7]]);
    });

    it.each<[Access]>([["view-only"], ["not-member"]])("comprovante: nega e registra com %s", async (access) => {
        const { requestUpload, created } = setup({ access });

        const result = await requestUpload(session, pdf);

        expect(result).toEqual({ success: false, error: "Sem permissão para anexar arquivos neste contexto" });
        expect(created).toEqual([]);
        expect(console.warn).toHaveBeenCalledWith(expect.stringMatching(/\[RequestUpload\].*partyId=7, contextId=3/));
    });

    it("erro inesperado vira falha genérica, sem vazar a mensagem", async () => {
        const { requestUpload } = setup({ createFails: true });

        expect(await requestUpload(session, png)).toEqual({ success: false, error: INTERNAL });
        expect(console.error).toHaveBeenCalled();
    });
});
