import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { prisma } from "@/lib/server/prisma";
import type { Prisma } from "@/prisma/generated/prisma/client";
import { CARD_FIXTURE_USERS as USERS, CARD_FIXTURES as F } from "@/prisma/seed/presets/card-fixtures.preset";

/**
 * Paridade com a caracterização do módulo antigo de operações (apagado na migração; o spec de
 * origem está no histórico do git): as mesmas combinações, pelo caminho novo (schema composto, compilador, handlers dos donos).
 * Cada `it` diz se grava igual ao legado ou qual é a DIFERENÇA, e todas as diferenças são
 * as permitidas pela tarefa (subcategoria obrigatória, fatura recalculada, conta conferida)
 * ou correções de mensagem e de data da `DEC-032`.
 */

const holder = vi.hoisted(() => ({ tx: null as unknown }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/server/prisma", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@/lib/server/prisma")>();
    const proxied = new Proxy(actual.prisma, {
        get(target, prop) {
            if (prop === "$transaction" && holder.tx) return (work: (tx: unknown) => unknown) => work(holder.tx);
            const value = Reflect.get(target, prop);
            return typeof value === "function" ? value.bind(target) : value;
        },
    });
    return { ...actual, prisma: proxied };
});

class Rollback extends Error {}

async function rolledBack(work: (tx: Prisma.TransactionClient) => Promise<void>) {
    try {
        await prisma.$transaction(
            async (tx) => {
                await work(tx);
                throw new Rollback();
            },
            { timeout: 60_000 },
        );
    } catch (error) {
        if (!(error instanceof Rollback)) throw error;
    }
}

let session: { contextId: number; partyId: number };
let ids: { root: number; leaf: number; wallet: number; card: number };
let executeOperation: typeof import("../factory").executeOperation;

beforeAll(async () => {
    ({ executeOperation } = await import("../factory"));
    const member = await prisma.contextMember.findFirstOrThrow({ where: { party: { auth: { email: USERS.owner.email } } } });
    session = { contextId: member.contextId, partyId: member.partyId };
    const byName = async (name: string) => (await prisma.balance.findFirstOrThrow({ where: { contextId: member.contextId, name } })).id;
    ids = { root: await byName(F.category.root), leaf: await byName(F.category.leaf), wallet: await byName(F.wallet), card: await byName(F.idle.name) };
});
afterAll(() => prisma.$disconnect());

async function execute(tx: Prisma.TransactionClient, draft: unknown) {
    holder.tx = tx;
    try {
        return await executeOperation(session, draft);
    } finally {
        holder.tx = null;
    }
}

async function readEntry(tx: Prisma.TransactionClient, id: number) {
    const entry = await tx.entry.findUniqueOrThrow({ where: { id }, include: { movements: true } });
    return {
        description: entry.description,
        type: entry.type,
        dueDate: entry.dueDate.toISOString(),
        competanceDate: entry.competanceDate?.toISOString() ?? null,
        movements: entry.movements.map(({ balanceId, amount, direction }) => ({ balanceId, amount, direction })).sort((a, b) => a.amount - b.amount),
    };
}

const readBalance = (tx: Prisma.TransactionClient, id: number) =>
    tx.balance.findUniqueOrThrow({ where: { id }, select: { contextId: true, name: true, balanceType: true, parentId: true, appearance: { select: { icon: true, color: true } } } });

const NOON = (day: string) => `${day}T12:00:00.000Z`;
const classified = () => ({ categoryId: ids.root, subcategoryId: ids.leaf, newCategory: null, newSubcategory: null });
const draft = (patch: Record<string, unknown> = {}, base: Record<string, unknown> = {}) => ({
    nature: "PAY",
    base: { accountId: ids.wallet, accountKind: "WALLET", amount: 4590, dueDate: "2026-03-05", description: "  Padaria  ", ...base },
    ...classified(),
    intents: {},
    ...patch,
});
const entryId = (result: { success: true; data: { nodes: Record<string, { id: number }> } }) => result.data.nodes["base.entry"]!.id;

async function ok(tx: Prisma.TransactionClient, payload: unknown) {
    const result = await execute(tx, payload);
    if (!result.success) throw new Error(result.error);
    return result;
}

async function rejects(payload: unknown, message: string | RegExp, prepare?: (tx: Prisma.TransactionClient) => Promise<void>) {
    await rolledBack(async (tx) => {
        await prepare?.(tx);
        const before = await tx.entry.count();
        const result = await execute(tx, payload);
        expect(result.success).toBe(false);
        if (!result.success) expect(result.error).toMatch(message);
        expect(await tx.entry.count()).toBe(before);
    });
}

describe("paridade: lançamento em carteira", () => {
    it("pagar: IGUAL ao legado (DIRECT, carteira negativa, subcategoria positiva, meio-dia UTC)", async () => {
        await rolledBack(async (tx) => {
            const result = await ok(tx, draft());
            expect(Object.keys(result.data.nodes)).toEqual(["base.classification", "base.entry"]);
            expect(await readEntry(tx, entryId(result))).toEqual({
                description: "Padaria",
                type: "DIRECT",
                dueDate: NOON("2026-03-05"),
                competanceDate: NOON("2026-03-05"),
                movements: [
                    { balanceId: ids.wallet, amount: -4590, direction: "DEBIT" },
                    { balanceId: ids.leaf, amount: 4590, direction: "CREDIT" },
                ],
            });
        });
    });

    it("receber: IGUAL ao legado (sinais e direções invertidos)", async () => {
        await rolledBack(async (tx) => {
            const result = await ok(tx, draft({ nature: "RECEIVE" }));
            expect((await readEntry(tx, entryId(result))).movements).toEqual([
                { balanceId: ids.leaf, amount: -4590, direction: "DEBIT" },
                { balanceId: ids.wallet, amount: 4590, direction: "CREDIT" },
            ]);
        });
    });

    it("DIFERENÇA: a competência informada na base é ignorada (era inalcançável na tela); vale o vencimento", async () => {
        await rolledBack(async (tx) => {
            const result = await ok(tx, draft({}, { competenceDate: "2026-04-01" }));
            expect(await readEntry(tx, entryId(result))).toMatchObject({ dueDate: NOON("2026-03-05"), competanceDate: NOON("2026-03-05") });
        });
    });
});

describe("paridade: lançamento em cartão", () => {
    const cardBase = () => ({ accountId: ids.card, accountKind: "CREDIT" });

    it("sem escolher fatura: IGUAL (competência = vencimento informado)", async () => {
        await rolledBack(async (tx) => {
            const result = await ok(tx, draft({}, cardBase()));
            expect(await readEntry(tx, entryId(result))).toMatchObject({
                dueDate: NOON("2026-03-05"),
                competanceDate: NOON("2026-03-05"),
                movements: [
                    { balanceId: ids.card, amount: -4590, direction: "DEBIT" },
                    { balanceId: ids.leaf, amount: 4590, direction: "CREDIT" },
                ],
            });
        });
    });

    it("com a fatura escolhida: IGUAL (competência = início da fatura que contém 2026-03-05)", async () => {
        await rolledBack(async (tx) => {
            const slice = { from: "2026-02-21", to: "2026-03-20", dueDate: "2026-03-28", label: "Março" };
            const result = await ok(tx, draft({ intents: { CHOOSE_CARD_INVOICE: slice } }, cardBase()));
            expect(await readEntry(tx, entryId(result))).toMatchObject({ dueDate: NOON("2026-03-05"), competanceDate: NOON("2026-02-21") });
        });
    });

    // O cartão não tem primeira fatura (DIR-DOM-043): a data antiga vale, mas pela fatura que o servidor calcula.
    it("DIFERENÇA: fatura anterior ao cadastro é aceita, no início real dela (o legado gravava 1999-01-07)", async () => {
        await rolledBack(async (tx) => {
            const slice = { from: "1999-01-07", to: "1999-01-08", dueDate: "1999-01-09", label: "antiga" };
            const result = await ok(tx, draft({ intents: { CHOOSE_CARD_INVOICE: slice } }, cardBase()));
            expect((await readEntry(tx, entryId(result))).competanceDate).toBe(NOON("1998-12-21"));
        });
    });

    it("DIFERENÇA: fatura com início errado mas dentro de um ciclo real é corrigida para o início real", async () => {
        await rolledBack(async (tx) => {
            const slice = { from: "2026-03-01", to: "2026-03-20", dueDate: "2026-03-28", label: "Março" };
            const result = await ok(tx, draft({ intents: { CHOOSE_CARD_INVOICE: slice } }, cardBase()));
            expect((await readEntry(tx, entryId(result))).competanceDate).toBe(NOON("2026-02-21"));
        });
    });
});

describe("paridade: categoria e subcategoria criadas no caminho", () => {
    const newCat = { name: "  Pets ", color: "#10B981", icon: "Dog" };
    const newSub = { name: "Ração", color: "#10B981", icon: "Bone" };

    it("nova categoria + nova subcategoria: IGUAL (duas categorias com aparência, lançamento na filha)", async () => {
        await rolledBack(async (tx) => {
            const result = await ok(tx, draft({ categoryId: null, subcategoryId: null, newCategory: newCat, newSubcategory: newSub }));
            const subId = result.data.nodes["base.classification"]!.id;
            const sub = await readBalance(tx, subId);
            expect(sub).toMatchObject({ contextId: session.contextId, name: "Ração", balanceType: "CATEGORY", appearance: { icon: "Bone", color: "#10B981" } });
            expect(await readBalance(tx, sub.parentId!)).toMatchObject({ name: "Pets", parentId: null, appearance: { icon: "Dog", color: "#10B981" } });
            expect((await readEntry(tx, entryId(result))).movements).toEqual([
                { balanceId: ids.wallet, amount: -4590, direction: "DEBIT" },
                { balanceId: subId, amount: 4590, direction: "CREDIT" },
            ]);
        });
    });

    it("nova subcategoria sob categoria existente: IGUAL", async () => {
        await rolledBack(async (tx) => {
            const result = await ok(tx, draft({ subcategoryId: null, newSubcategory: { name: "Feira", color: "#F59E0B", icon: "Apple" } }));
            const subId = result.data.nodes["base.classification"]!.id;
            expect(await readBalance(tx, subId)).toMatchObject({ name: "Feira", parentId: ids.root });
        });
    });

    it("nome repetido é aceito (BUG-008): IGUAL", async () => {
        await rolledBack(async (tx) => {
            await ok(tx, draft({ categoryId: null, subcategoryId: null, newCategory: { ...newCat, name: F.category.root }, newSubcategory: { ...newSub, name: F.category.leaf } }));
            expect(await tx.balance.count({ where: { contextId: session.contextId, name: F.category.root } })).toBe(2);
        });
    });

    it("DIFERENÇA: só a nova categoria não cria mais uma \"Nova Subcategoria\" sozinha; a subcategoria é obrigatória", async () => {
        await rejects(draft({ categoryId: null, subcategoryId: null, newCategory: newCat }), /subcategoria/i);
    });
});

describe("paridade: o que o legado aceitava sem conferir", () => {
    it("DIFERENÇA: só a categoria, sem subcategoria, é recusada (o legado gravava na raiz)", async () => {
        await rejects(draft({ subcategoryId: null }), /subcategoria/i);
    });

    it("DIFERENÇA: cartão marcado como carteira é recusado (o servidor confere o tipo da conta)", async () => {
        await rejects(draft({ nature: "PAY" }, { accountId: ids.card, accountKind: "WALLET" }), /./);
    });

    it("DIFERENÇA: receber em cartão é recusado, em português e sem chave técnica", async () => {
        await rejects(draft({ nature: "RECEIVE" }, { accountId: ids.card, accountKind: "CREDIT" }), /cartão/i);
    });

    it("DIFERENÇA: um cartão no lugar da subcategoria é recusado (a contraparte é resolvida pelo dono das categorias)", async () => {
        await rejects(draft({ categoryId: ids.card, subcategoryId: ids.card }), /./);
    });
});

describe("paridade: recusas", () => {
    it("sem categoria: IGUAL na recusa", async () => {
        await rejects(draft({ categoryId: null, subcategoryId: null }), /./);
    });

    it("fatura com conta de carteira: IGUAL na recusa, com mensagem em português", async () => {
        await rejects(
            draft({ intents: { CHOOSE_CARD_INVOICE: { from: "2026-02-21", to: "2026-03-20", dueDate: "2026-03-28", label: "Março" } } }),
            "A fatura só pode ser escolhida em compras no cartão.",
        );
    });

    it("subcategoria arquivada: recusada pelo dono das categorias", async () => {
        await rejects(draft(), /./, async (tx) => {
            await tx.balance.update({ where: { id: ids.leaf }, data: { removedAt: new Date() } });
        });
    });

    it("conta arquivada: recusada pelo dono da conta", async () => {
        await rejects(draft(), /./, async (tx) => {
            await tx.balance.update({ where: { id: ids.wallet }, data: { removedAt: new Date() } });
        });
    });
});
