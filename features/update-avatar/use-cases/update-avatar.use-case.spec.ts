import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Attachment } from "@/domain/storage/models/attachment.schema";
import { makeUpdateAvatar } from "./update-avatar.use-case";

const session = { partyId: 7, contextId: 1 };
const attachment = (over: Partial<Attachment> = {}) =>
    ({ id: "a1", key: "avatars/a1.png", ownerPartyId: 7, status: "CONFIRMED", ...over }) as Attachment;

beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => vi.restoreAllMocks());

function setup(found: Attachment | null, options: { storageFails?: boolean; updateFails?: boolean } = {}) {
    const saved: Array<[number, string]> = [];
    const signed: Array<[string, number | undefined]> = [];
    const updateAvatar = makeUpdateAvatar({
        findAttachment: async () => found,
        saveAvatar: async (partyId, key) => {
            if (options.updateFails) throw new Error("falha");
            saved.push([partyId, key]);
        },
        createDownloadUrl: async (key, expiresInSec) => {
            if (options.storageFails) throw new Error("s3 fora do ar");
            signed.push([key, expiresInSec]);
            return `https://cdn/${key}`;
        },
    });
    return { updateAvatar, saved, signed };
}

describe("updateAvatar", () => {
    it("grava a chave do anexo confirmado e devolve a URL assinada por 24 h", async () => {
        const { updateAvatar, saved, signed } = setup(attachment());

        expect(await updateAvatar(session, "a1")).toEqual({ success: true, data: { avatarUrl: "https://cdn/avatars/a1.png" } });
        expect(saved).toEqual([[7, "avatars/a1.png"]]);
        expect(signed).toEqual([["avatars/a1.png", 86400]]);
    });

    it("se a assinatura falhar, mantém o avatar gravado e devolve a chave", async () => {
        const { updateAvatar, saved } = setup(attachment(), { storageFails: true });

        expect(await updateAvatar(session, "a1")).toEqual({ success: true, data: { avatarUrl: "avatars/a1.png" } });
        expect(saved).toHaveLength(1);
    });

    it("recusa anexo inexistente", async () => {
        const { updateAvatar, saved } = setup(null);

        expect(await updateAvatar(session, "a1")).toEqual({ success: false, error: "Anexo não encontrado" });
        expect(saved).toEqual([]);
    });

    it("recusa anexo de outra pessoa", async () => {
        const { updateAvatar, saved } = setup(attachment({ ownerPartyId: 8 }));

        expect(await updateAvatar(session, "a1")).toEqual({ success: false, error: "Sem permissão para utilizar este anexo" });
        expect(saved).toEqual([]);
    });

    it("recusa anexo não confirmado", async () => {
        const { updateAvatar, saved } = setup(attachment({ status: "PENDING" }));

        expect(await updateAvatar(session, "a1")).toEqual({ success: false, error: "O upload da foto ainda não foi confirmado" });
        expect(saved).toEqual([]);
    });

    it("em exceção loga e devolve mensagem genérica", async () => {
        const { updateAvatar } = setup(attachment(), { updateFails: true });

        expect(await updateAvatar(session, "a1")).toEqual({
            success: false,
            error: "Ocorreu um erro interno. Tente novamente mais tarde.",
        });
        expect(console.error).toHaveBeenCalledTimes(1);
    });
});
