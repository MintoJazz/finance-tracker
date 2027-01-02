import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CreatePendingAttachment } from "@/domain/storage/models/attachment.schema";
import { makeRequestUpload } from "./request-upload.use-case";

const session = { partyId: 7, contextId: 3 };
const INTERNAL = "Ocorreu um erro interno. Tente novamente mais tarde.";
const png = { name: "a.png", mimeType: "image/png", size: 1000 };

beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
});

function setup({ createFails = false, wait = null as number | null } = {}) {
    const created: CreatePendingAttachment[] = [];
    const uploadParams: unknown[] = [];
    const counted: string[] = [];
    const requestUpload = makeRequestUpload({
        registerAttempts: async (rules) => {
            counted.push(...rules.map((rule) => rule.key));
            return wait;
        },
        createPending: async (data) => {
            if (createFails) throw new Error("conexão recusada");
            created.push(data);
        },
        createUploadUrl: async (params) => {
            uploadParams.push(params);
            return "https://s3.test/put";
        },
    });
    return { requestUpload, created, uploadParams, counted };
}

describe("requestUpload", () => {
    it("grava pendente na chave de quem enviou e devolve a URL", async () => {
        const { requestUpload, created, uploadParams } = setup();

        const result = await requestUpload(session, png);

        if (!result.success) throw new Error(result.error);
        expect(result.data.uploadUrl).toBe("https://s3.test/put");
        expect(created).toEqual([
            {
                id: result.data.attachmentId,
                key: `parties/7/${result.data.attachmentId}.png`,
                mimeType: "image/png",
                size: 1000,
                ownerPartyId: 7,
            },
        ]);
        expect(uploadParams).toEqual([{ key: created[0].key, mimeType: "image/png", size: 1000, expiresInSec: 300 }]);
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

    it("acima do limite de envios, recusa com a espera e não grava", async () => {
        const { requestUpload, created, uploadParams } = setup({ wait: 125 });

        expect(await requestUpload(session, png)).toEqual({
            success: false,
            error: "Muitos envios seguidos. Tente de novo em 3 min.",
        });
        expect(created).toEqual([]);
        expect(uploadParams).toEqual([]);
    });

    it("conta por pessoa, e arquivo inválido não gasta envio", async () => {
        const { requestUpload, counted } = setup();

        await requestUpload(session, { ...png, mimeType: "application/pdf" });
        expect(counted).toEqual([]);

        await requestUpload(session, png);
        expect(counted).toEqual(["upload:party:7"]);
    });

    it("erro inesperado vira falha genérica, sem vazar a mensagem", async () => {
        const { requestUpload } = setup({ createFails: true });

        expect(await requestUpload(session, png)).toEqual({ success: false, error: INTERNAL });
        expect(console.error).toHaveBeenCalled();
    });
});
