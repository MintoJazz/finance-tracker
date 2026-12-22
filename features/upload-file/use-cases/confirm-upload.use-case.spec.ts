import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Attachment } from "@/domain/storage/models/attachment.schema";
import { makeConfirmUpload } from "./confirm-upload.use-case";

const ID = "5b1c1b0e-6a0f-4c1e-9d1b-0a5d2f7c9a11";
const session = { partyId: 7, contextId: 3 };
const INTERNAL = "Ocorreu um erro interno. Tente novamente mais tarde.";
const pending: Attachment = {
    id: ID,
    key: "parties/7/avatar/x.png",
    purpose: "AVATAR",
    mimeType: "image/png",
    size: 1000,
    status: "PENDING",
    ownerPartyId: 7,
    contextId: null,
    createdAt: new Date(),
    confirmedAt: null,
};

beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
});

function setup({
    found = pending as Attachment | null,
    stored = { size: 1000, mimeType: "image/png" } as { size: number; mimeType: string } | null,
    headFails = false,
} = {}) {
    const confirmedIds: string[] = [];
    const heads: string[] = [];
    const confirmUpload = makeConfirmUpload({
        findById: async () => found,
        markConfirmed: async (id) => {
            confirmedIds.push(id);
            return { ...pending, status: "CONFIRMED" };
        },
        head: async (key) => {
            heads.push(key);
            if (headFails) throw new Error("s3 fora do ar");
            return stored;
        },
    });
    return { confirmUpload, confirmedIds, heads };
}

describe("confirmUpload", () => {
    it("confirma quando o objeto existe e bate com o registro", async () => {
        const { confirmUpload, confirmedIds } = setup();

        expect(await confirmUpload(session, ID)).toEqual({
            success: true,
            data: { attachmentId: ID, key: pending.key, status: "CONFIRMED" },
        });
        expect(confirmedIds).toEqual([ID]);
    });

    it("é idempotente para anexo já confirmado, sem consultar o storage nem gravar", async () => {
        const { confirmUpload, confirmedIds, heads } = setup({ found: { ...pending, status: "CONFIRMED" } });

        expect(await confirmUpload(session, ID)).toEqual({
            success: true,
            data: { attachmentId: ID, key: pending.key, status: "CONFIRMED" },
        });
        expect(confirmedIds).toEqual([]);
        expect(heads).toEqual([]);
    });

    it("rejeita anexo inexistente e dono diferente", async () => {
        expect(await setup({ found: null }).confirmUpload(session, ID)).toEqual({ success: false, error: "Anexo não encontrado" });
        expect(await setup({ found: { ...pending, ownerPartyId: 99 } }).confirmUpload(session, ID)).toEqual({
            success: false,
            error: "Sem permissão para confirmar este anexo",
        });
    });

    it("rejeita objeto ausente ou divergente do registro, sem gravar", async () => {
        const missing = setup({ stored: null });
        expect(await missing.confirmUpload(session, ID)).toEqual({ success: false, error: "Arquivo não encontrado no storage" });

        const size = setup({ stored: { size: 1, mimeType: "image/png" } });
        expect(await size.confirmUpload(session, ID)).toEqual({ success: false, error: "Tamanho do arquivo diverge do registro" });

        const mime = setup({ stored: { size: 1000, mimeType: "image/jpeg" } });
        expect(await mime.confirmUpload(session, ID)).toEqual({ success: false, error: "Tipo do arquivo diverge do registro" });

        expect([...missing.confirmedIds, ...size.confirmedIds, ...mime.confirmedIds]).toEqual([]);
    });

    it("erro do storage vira falha genérica", async () => {
        expect(await setup({ headFails: true }).confirmUpload(session, ID)).toEqual({ success: false, error: INTERNAL });
    });
});
