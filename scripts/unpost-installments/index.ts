/**
 * Passa os parcelamentos sem cartão para a regra de `DEC-045`: estorna os lançamentos das parcelas em aberto, para que
 * cada uma seja lançada ao pagar. Nada é apagado, e a dívida continua a mesma, pelo contrato. Os arquivados ficam como
 * estão. Pode rodar mais de uma vez.
 *
 *   npm run db:unpost-installments               # só lista o que seria feito, no banco de `DATABASE_URL`
 *   npm run db:unpost-installments -- --apply    # estorna
 */
import { bindAgreementQueries } from "@/domain/agreements/infra/instances";
import { resolveSettlementRoute } from "@/domain/agreements/core/settlement-route";
import type { AgreementAccount } from "@/domain/agreements/models/agreement-account.schema";
import { DomainError } from "@/lib/domain-error";
import { prisma } from "@/lib/server/prisma";
import { unpostInstallment } from "./convert";
import type { ParcelDecision, ParcelPlan, PostedParcel } from "./plan";

/** `REFUSED`: o razão não aceita o estorno, ou ele mudaria a dívida; o parcelamento inteiro fica como está. */
type Kind = ParcelDecision["kind"] | "REFUSED" | "DISABLED" | "OTHER_SPACE";

const LABELS: Record<Kind, string> = {
    REVERSE: "Parcelas em aberto: o lançamento é estornado",
    DIVERGES: "Parcelas em aberto, mas o lançamento não bate com o contrato: não mexe, confira à mão",
    REFUSED: "Parcelamentos em que o estorno foi recusado: não mexe",
    DISABLED: "Parcelamentos desativados: não mexe",
    OTHER_SPACE: "Parcelamentos combinados com outra pessoa: não mexe",
    HAS_PAYMENT: "Parcelas pagas, ou pagas em parte: não mexe",
    ALREADY_OPEN: "Parcelas sem lançamento: já estão na regra nova",
};

const show = ({ amount, date }: PostedParcel) => `${(amount / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} em ${date}`;
const detail = (decision: ParcelDecision) => {
    if (decision.kind === "REVERSE") return `, ${show(decision.posted)}`;
    return decision.kind === "DIVERGES" ? `, lançado ${show(decision.posted)}, contrato ${decision.contract ? show(decision.contract) : "sem esta parcela"}` : "";
};

class DryRun extends Error {}

/** Sem `apply`, faz o mesmo e desfaz no fim: a listagem mostra o que de fato aconteceria. */
async function unpost(contextId: number, account: AgreementAccount, apply: boolean): Promise<ParcelPlan[] | { refused: string }> {
    let plan: ParcelPlan[] = [];
    try {
        await prisma.$transaction(
            async (tx) => {
                plan = await unpostInstallment(tx, contextId, account);
                if (!apply) throw new DryRun();
            },
            { timeout: 60_000 },
        );
    } catch (error) {
        if (error instanceof DomainError) return { refused: error.message };
        if (!(error instanceof DryRun)) throw error;
    }
    return plan;
}

async function main() {
    const apply = process.argv.includes("--apply");
    const lines: Partial<Record<Kind, string[]>> = {};
    const add = (kind: Kind, line: string) => void (lines[kind] ??= []).push(line);
    const { listAgreementAccounts, listSettlementLinks } = bindAgreementQueries(prisma);

    for (const context of await prisma.financialContext.findMany({ select: { id: true, name: true }, orderBy: { id: "asc" } })) {
        const accounts = (await listAgreementAccounts(context.id)).filter(({ type }) => type === "INSTALLMENT");
        const links = await listSettlementLinks(accounts.map(({ id }) => id), context.id);

        for (const account of accounts) {
            const label = `${context.name}: ${account.name} (${account.id})`;
            const route = resolveSettlementRoute(account.id, context.id, links).kind;
            if (route === "CARD") continue;
            if (route === "OTHER_SPACE") add("OTHER_SPACE", label);
            else if (!account.isEnabled) add("DISABLED", label);
            else {
                const result = await unpost(context.id, account, apply);
                if ("refused" in result) add("REFUSED", `${label}: ${result.refused}`);
                else for (const { number, count, decision } of result) add(decision.kind, `${label}, parcela ${number}/${count}${detail(decision)}`);
            }
        }
    }

    for (const [kind, label] of Object.entries(LABELS)) {
        const found = lines[kind as Kind] ?? [];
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
