import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Profile } from "@/domain/auth/models/profile.schema";
import type { UserContextOption } from "@/domain/space/models/user-context-option.schema";
import { failure, success, type Result } from "@/types/result.types";
import { makeGetUserContext } from "./get-user-context.use-case";

const session = { partyId: 7, contextId: 3 };
const profile = (avatarUrl: string | null): Profile => ({ id: 7, name: "Ana", email: "ana@teste.com", avatarUrl, initials: "A" });
const contexts: UserContextOption[] = [{ id: 3, name: "Pessoal", role: "OWNER", isDefault: true }];

beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => vi.restoreAllMocks());

function setup(
    options: {
        profile?: Profile | null;
        spaces?: Result<UserContextOption[]>;
        storageFails?: boolean;
        findFails?: Error;
    } = {},
) {
    const signed: Array<[string, number | undefined]> = [];
    const getUserContext = makeGetUserContext({
        findProfile: async () => {
            if (options.findFails) throw options.findFails;
            return options.profile === undefined ? profile(null) : options.profile;
        },
        listSpaces: async () => options.spaces ?? success(contexts),
        createDownloadUrl: async (key, expiresInSec) => {
            if (options.storageFails) throw new Error("s3 fora do ar");
            signed.push([key, expiresInSec]);
            return `https://cdn/${key}`;
        },
    });
    return { getUserContext, signed };
}

describe("getUserContext", () => {
    it("junta perfil, espaços e o espaço ativo da sessão", async () => {
        const { getUserContext } = setup();

        expect(await getUserContext(session)).toEqual({
            success: true,
            data: { profile: profile(null), contexts, activeContextId: 3 },
        });
    });

    it("recusa identificador inválido", async () => {
        const { getUserContext } = setup();

        expect(await getUserContext({ partyId: 0, contextId: 3 })).toEqual({
            success: false,
            error: "Identificador de usuário inválido.",
        });
    });

    it("recusa perfil inexistente", async () => {
        const { getUserContext } = setup({ profile: null });

        expect(await getUserContext(session)).toEqual({ success: false, error: "Perfil de usuário não encontrado." });
    });

    it("propaga a falha dos espaços", async () => {
        const { getUserContext } = setup({ spaces: failure("Erro ao carregar espaços") });

        expect(await getUserContext(session)).toEqual({ success: false, error: "Erro ao carregar espaços" });
    });

    it("assina a chave do storage por 24 h", async () => {
        const { getUserContext, signed } = setup({ profile: profile("avatars/a.png") });

        const result = await getUserContext(session);

        expect(result.success && result.data.profile.avatarUrl).toBe("https://cdn/avatars/a.png");
        expect(signed).toEqual([["avatars/a.png", 86400]]);
    });

    it.each(["https://x.com/a.png", "http://x.com/a.png", "/a.png"])("mantém %s sem assinar", async (value) => {
        const { getUserContext, signed } = setup({ profile: profile(value) });

        const result = await getUserContext(session);

        expect(result.success && result.data.profile.avatarUrl).toBe(value);
        expect(signed).toEqual([]);
    });

    it("se a assinatura falhar, devolve o perfil sem avatar", async () => {
        const { getUserContext } = setup({ profile: profile("k.png"), storageFails: true });

        const result = await getUserContext(session);

        expect(result.success && result.data.profile).toEqual(profile(null));
    });

    it("em exceção loga e devolve mensagem genérica", async () => {
        const { getUserContext } = setup({ findFails: new Error("conexão recusada") });

        expect(await getUserContext(session)).toEqual({
            success: false,
            error: "Ocorreu um erro interno. Tente novamente mais tarde.",
        });
        expect(console.error).toHaveBeenCalledTimes(1);
    });
});
