import assert from "node:assert/strict";
import { beforeAll, describe, it } from "vitest";
import { prisma } from "@/lib/server/prisma";
import {
    RECURRENCE_FIXTURE_USERS as USERS,
    RECURRENCE_FIXTURES as F,
} from "@/prisma/seed/presets/recurrence-fixtures.preset";
import { toSubcategoryOption } from "@/domain/categories/core/subcategory-option";
import { overdueBalanceQueries } from "@/domain/movements/infra/instances";
import { makeRecurrenceQueries } from "@/domain/recurrences/infra/instances";

describe("RecurrencePrismaQueries - Integração com as fixtures", () => {
    const queries = makeRecurrenceQueries({
        findOverdueBalanceIds: overdueBalanceQueries.findOverdueBalanceIds,
        toSubcategoryOption,
    });
    let contextId: number;
    let otherContextId: number;

    const contextOf = async (email: string) => {
        const member = await prisma.contextMember.findFirst({
            where: { party: { auth: { email } } },
            select: { contextId: true },
        });
        assert.ok(member, `seed sem ${email}: rode npm run db:seed:reset`);
        return member.contextId;
    };

    type Filter = Parameters<typeof queries.listRecurrences>[2];

    const list = async (id: number, filter?: Filter) =>
        filter?.archivedOnly
            ? queries.listArchivedRecurrences(id)
            : (await queries.listRecurrences(id, { page: 1, pageSize: 100 }, filter)).data;

    const names = async (filter?: Filter) => (await list(contextId, filter)).map((item) => item.name);

    const sorted = (...list: { name: string }[]) => list.map((i) => i.name).sort((a, b) => a.localeCompare(b));

    beforeAll(async () => {
        contextId = await contextOf(USERS.owner.email);
        otherContextId = await contextOf(USERS.other.email);
    });

    it("lista só recorrências ativas no contexto, sem ONCE, terminadas e arquivadas", async () => {
        assert.deepEqual(
            await names(),
            sorted(F.active, F.overdue, F.paid, F.reversed, F.receivable, F.inactive, F.future, F.weekly, F.yearly)
        );
    });

    it("lista só as arquivadas", async () => {
        assert.deepEqual(await names({ active: "ALL", archivedOnly: true }), sorted(F.archived));
    });

    it("marca em atraso só provisão vencida sem pagamento nem estorno", async () => {
        assert.deepEqual(await names({ active: "OVERDUE" }), sorted(F.overdue, F.receivable));
    });

    it("ACTIVE exclui atrasadas, desativadas e futuras", async () => {
        assert.deepEqual(await names({ active: "ACTIVE" }), sorted(F.active, F.paid, F.reversed, F.weekly, F.yearly));
    });

    it("INACTIVE traz desativadas e futuras", async () => {
        assert.deepEqual(await names({ active: "INACTIVE" }), sorted(F.inactive, F.future));
    });

    it("filtra por direção, frequência e busca (nome ou subcategoria)", async () => {
        assert.deepEqual(await names({ active: "ALL", direction: "CREDIT" }), sorted(F.receivable));
        assert.deepEqual(await names({ active: "ALL", frequency: "WEEKLY" }), sorted(F.weekly));
        assert.deepEqual(await names({ active: "ALL", q: "todo ano" }), sorted(F.yearly));
        assert.equal((await names({ active: "ALL", q: "assinaturas" })).length, 9);
        assert.deepEqual(await names({ active: "INACTIVE", q: "futura" }), sorted(F.future));
    });

    it("o total sem filtro ignora busca, direção, frequência e situação", async () => {
        const page = await queries.listRecurrences(
            contextId,
            { page: 1, pageSize: 100 },
            { active: "OVERDUE", direction: "CREDIT", frequency: "MONTHLY", q: "a" },
        );
        assert.ok(page.total < 9);
        assert.equal(page.unfilteredTotal, 9);
    });

    it("monta o resumo com valor, prazos, categoria e situação", async () => {
        const [item] = await list(contextId, { active: "ALL", q: F.yearly.name });
        assert.equal(item.currentAmount, F.yearly.amount);
        assert.equal(item.frequency, "YEARLY");
        assert.equal(item.dueDay, F.yearly.dueDay);
        assert.equal(item.dueMonth, F.yearly.dueMonth);
        assert.equal(item.category?.name, F.category.leaf);
        assert.equal(item.category?.parentName, F.category.root);
        assert.equal(item.startsAt, "2026-01-01");
        assert.equal(item.endsAt, null);
        assert.equal(item.status, "ACTIVE");
    });

    it("busca por id traz terminada e arquivada, mas não a de outro contexto nem ONCE", async () => {
        const idOf = async (name: string) =>
            (await prisma.balance.findFirstOrThrow({ where: { name }, select: { id: true } })).id;

        assert.equal((await queries.findRecurrenceById(await idOf(F.archived.name), contextId))?.isArchived, true);
        assert.equal((await queries.findRecurrenceById(await idOf(F.ended.name), contextId))?.endsAt, F.ended.endsAt);
        assert.equal(await queries.findRecurrenceById(await idOf(F.once.name), contextId), null);
        assert.equal(await queries.findRecurrenceById(await idOf(F.otherContext.name), contextId), null);
    });

    it("o atraso de um contexto não vaza para outro (DIR-ARQ-011)", async () => {
        const other = await list(otherContextId, { active: "OVERDUE" });
        assert.deepEqual(other.map((i) => i.name), [F.otherContext.name]);
        assert.ok(!(await names({ active: "OVERDUE" })).includes(F.otherContext.name));
    });

    it("pagina e conta no banco", async () => {
        const first = await queries.listRecurrences(contextId, { page: 1, pageSize: 4 });
        const last = await queries.listRecurrences(contextId, { page: 3, pageSize: 4 });
        assert.deepEqual([first.data.length, first.total, first.pageCount, last.data.length], [4, 9, 3, 1]);
    });
});
