/**
 * Passa os pontuais em aberto para a regra de `DEC-039`: estorna a conta que eles lançaram ao nascer, para que
 * seja lançada ao pagar. Nada é apagado, e a dívida continua a mesma, pelo contrato. Pode rodar mais de uma vez.
 *
 *   npm run db:unpost-one-times               # só lista o que seria feito, no banco de `DATABASE_URL`
 *   npm run db:unpost-one-times -- --apply    # estorna
 */
import { bindAgreementQueries, bindAgreementRepository } from "@/domain/agreements/infra/instances";
import { resolveSettlementRoute } from "@/domain/agreements/core/settlement-route";
import type { AgreementAccount } from "@/domain/agreements/models/agreement-account.schema";
import { bindMovementRepository } from "@/domain/movements/infra/instances";
import { DomainError } from "@/lib/domain-error";
import { prisma } from "@/lib/server/prisma";
import type { Prisma } from "@/prisma/generated/prisma/client";
import { planUnpost, type PostedBill, type UnpostDecision } from "./plan";

/** `REFUSED`: o razão não aceita o estorno, como numa categoria arquivada. */
type Outcome = UnpostDecision | { kind: "REFUSED"; reason: string };

const LABELS: Record<Outcome["kind"], string> = {
    REVERSE: "Em aberto: a conta lançada é estornada",
    DIVERGES: "Em aberto, mas a conta lançada não bate com o contrato: não mexe, confira à mão",
    REFUSED: "Em aberto, mas o estorno foi recusado: não mexe",
    DISABLED: "Desativado: não mexe",
    HAS_PAYMENT: "Com pagamento ou cobrança: não mexe",
    ALREADY_OPEN: "Sem lançamento: já está na regra nova",
};

const isOneTime = ({ type, contract }: AgreementAccount) => (type === "PAYABLE" || type === "RECEIVABLE") && contract.frequency === "ONCE";
const show = ({ amount, dueDate }: PostedBill) => `${(amount / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} em ${dueDate}`;
const detail = (decision: Outcome) => {
    if (decision.kind === "REFUSED") return `: ${decision.reason}`;
    if (decision.kind === "REVERSE") return `, ${show(decision.posted)}`;
    return decision.kind === "DIVERGES" ? `, lançado ${show(decision.posted)}, contrato ${show(decision.contract)}` : "";
};

/** Os pontuais do próprio espaço; os combinados com outra pessoa ficam de fora. */
async function listOwnOneTimes(contextId: number): Promise<AgreementAccount[]> {
    const { listAgreementAccounts, listSettlementLinks } = bindAgreementQueries(prisma);
    const accounts = await listAgreementAccounts(contextId);
    const links = await listSettlementLinks(accounts.map(({ id }) => id), contextId);
    return accounts.filter((account) => isOneTime(account) && resolveSettlementRoute(account.id, contextId, links).kind !== "OTHER_SPACE");
}

async function decide(client: Prisma.TransactionClient, contextId: number, account: AgreementAccount): Promise<UnpostDecision> {
    const entries = await bindMovementRepository(client).listLiveEntries(account.id, contextId, null);
    const contract = await bindAgreementRepository(client).findContract(account.id, contextId);
    const amount = (contract?.amountEntries ?? []).reduce((sum, entry) => sum + entry.amount, 0);
    return planUnpost(account.id, account.isEnabled, entries, { amount, dueDate: account.contract.startsAt });
}

class DryRun extends Error {}

/** Decide e estorna com a conta travada. Sem `apply`, faz o mesmo e desfaz no fim: a listagem mostra o que de fato aconteceria. */
async function unpost(contextId: number, account: AgreementAccount, apply: boolean): Promise<Outcome> {
    let decision: UnpostDecision | undefined;
    try {
        await prisma.$transaction(async (tx) => {
            const { lockBalance, createReversal } = bindMovementRepository(tx);
            await lockBalance(contextId, account.id);
            decision = await decide(tx, contextId, account);
            if (decision.kind === "REVERSE") await createReversal(contextId, decision.entryId);
            if (!apply) throw new DryRun();
        });
    } catch (error) {
        if (error instanceof DomainError) return { kind: "REFUSED", reason: error.message };
        if (!(error instanceof DryRun)) throw error;
    }
    return decision!;
}

async function main() {
    const apply = process.argv.includes("--apply");
    const lines: Record<string, string[]> = {};

    for (const context of await prisma.financialContext.findMany({ select: { id: true, name: true }, orderBy: { id: "asc" } })) {
        for (const account of await listOwnOneTimes(context.id)) {
            const decision = await unpost(context.id, account, apply);
            (lines[decision.kind] ??= []).push(`${context.name}: ${account.name} (${account.id})${detail(decision)}`);
        }
    }

    for (const [kind, label] of Object.entries(LABELS)) {
        const found = lines[kind] ?? [];
        console.log(`\n${label}: ${found.length}`);
        for (const line of found) console.log(`  - ${line}`);
    }
    console.log(apply ? "\nFeito. Rode `npm run check:db` para conferir o razão." : "\nNada foi gravado. Para estornar, rode de novo com `-- --apply`.");
}

main()
    .catch((error) => {
        console.error("❌", error instanceof Error ? error.message : error);
        process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
