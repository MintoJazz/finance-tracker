import { buildOneTimeAccount } from "@/domain/agreements/core/one-time-agreement";
import type { NewSettlementRuleVersion } from "@/domain/agreements/models/agreement.schema";
import { assertCardAcceptsEntry } from "@/domain/cards/core/card-entry-rule";
import type { CardEntity } from "@/domain/cards/models/card.schema";
import type { CategoryClassificationValues } from "@/domain/categories/models/category-classification.schema";
import type { InvoicePart } from "@/domain/cycles/core/itemize-invoices";
import { CycleRefSchema, type CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import { buildDirectEntry } from "@/domain/movements/core/build-direct-entry";
import { DirectEntryNatureSchema } from "@/domain/movements/models/direct-entry.schema";
import type { EntryRecord } from "@/domain/movements/models/entry.schema";
import type { NodeHandlers } from "@/domain/operations/core/execute-plan";
import { AccountKindSchema, type AccountKind } from "@/domain/operations/models/operation-draft.schema";
import { assertWalletAcceptsEntry } from "@/domain/wallets/core/wallet-entry-rule";
import type { WalletEntity } from "@/domain/wallets/models/wallet.schema";
import { DomainError } from "@/lib/domain-error";
import { CivilDateSchema } from "@/lib/schemas/civil-date.schema";
import { z } from "zod";

type CyclePaymentRequest = {
    cycle: CycleRef;
    remaining: number;
    total: number;
    amount: number;
    paidOn: string;
    payer: { kind: AccountKind; id: number };
    /** Um dia da fatura escolhida; `null` usa a do dia do pagamento. */
    invoiceOn: string | null;
    /** A categoria escolhida ao pagar o acordo que ainda não tem uma. */
    categoryId: number | null;
};

/** As portas dos donos que os handlers usam, já ligadas à transação da operação. */
export type NodePorts = {
    findWallet: (id: number, contextId: number) => Promise<WalletEntity | null>;
    findCard: (id: number, contextId: number) => Promise<CardEntity | null>;
    resolveSubcategoryId: (contextId: number, data: CategoryClassificationValues) => Promise<number>;
    createEntry: (contextId: number, entry: EntryRecord) => Promise<{ id: number }>;
    /** O ciclo do cartão que contém a data (`cycles`); `null` quando o cartão não tem ciclo nela. */
    findCyclePeriod: (contextId: number, cardId: number, date: string) => Promise<{ from: string; to: string } | null>;
    /** Grava o pagamento de um ciclo (`pay-cycle`), com a trava e as conferências dele. */
    settleCycle: (contextId: number, payment: CyclePaymentRequest) => Promise<{ id: number }>;
    /** Tira do valor não detalhado das faturas do cartão o que vai ser lançado (`define-invoice-amount`). */
    itemizeInvoices: (contextId: number, cardId: number, parts: InvoicePart[]) => Promise<void>;
    /** A conta a pagar ou a receber com o contrato dela (`agreements`). */
    createAgreementAccount: (account: ReturnType<typeof buildOneTimeAccount> & { contextId: number; parentId: number | null }) => Promise<{ id: number }>;
    saveSettlementRule: (rule: NewSettlementRuleVersion) => Promise<void>;
};

const EntryInputSchema = z.object({
    nature: DirectEntryNatureSchema,
    accountKind: AccountKindSchema,
    amount: z.number(),
    description: z.string(),
    dueDate: CivilDateSchema,
    competenceDate: CivilDateSchema.nullable(),
    competenceCycleOfAccount: z.boolean(),
    /** A compra já está no total que veio do banco (`DIR-DOM-044`). */
    alreadyInInvoiceTotal: z.boolean().optional(),
});

const PayCycleInputSchema = z.object({
    cycle: CycleRefSchema,
    remaining: z.number(),
    total: z.number(),
    amount: z.number(),
    paidOn: CivilDateSchema,
    accountKind: AccountKindSchema,
    invoiceOn: CivilDateSchema.nullable(),
});

const OneTimeInputSchema = z.object({
    nature: DirectEntryNatureSchema,
    name: z.string(),
    amount: z.number().nullable(),
    dueDate: CivilDateSchema,
    accountKind: AccountKindSchema.nullable(),
});

/**
 * O registro de handlers: uma linha por tipo de nó, ligando o nó à porta de escrita do dono. O
 * servidor confere a conta pelo dono (tipo, espaço, arquivamento) e a contrapartida pela
 * classificação; nada vem confiado do cliente.
 */
export function makeNodeHandlers(ports: NodePorts): NodeHandlers {
    const assertAccountAcceptsEntry = async (kind: AccountKind, id: number, contextId: number) => {
        if (kind === "CREDIT") assertCardAcceptsEntry(await ports.findCard(id, contextId));
        else assertWalletAcceptsEntry(await ports.findWallet(id, contextId));
    };

    return {
        RESOLVE_CLASSIFICATION: async ({ node, contextId }) => ({
            id: await ports.resolveSubcategoryId(contextId, node.input as CategoryClassificationValues),
        }),

        CREATE_DIRECT_ENTRY: async ({ node, contextId, ref }) => {
            const input = EntryInputSchema.parse(node.input);
            const accountId = ref("account");

            await assertAccountAcceptsEntry(input.accountKind, accountId, contextId);

            // A fatura vale pelo ciclo que o servidor calcula para o cartão, não pelo que veio do cliente.
            let competenceDate = input.competenceDate;
            if (input.competenceCycleOfAccount) {
                const period = competenceDate ? await ports.findCyclePeriod(contextId, accountId, competenceDate) : null;
                if (!period) throw new DomainError("Fatura não encontrada para este cartão. Escolha outra fatura.");
                competenceDate = period.from;
            }

            if (input.alreadyInInvoiceTotal) await ports.itemizeInvoices(contextId, accountId, [{ day: competenceDate ?? input.dueDate, amount: input.amount }]);

            return ports.createEntry(
                contextId,
                buildDirectEntry({
                    nature: input.nature,
                    accountId,
                    counterpartId: ref("counterpart"),
                    amount: input.amount,
                    description: input.description,
                    dueDate: input.dueDate,
                    competenceDate,
                }),
            );
        },

        PAY_CYCLE: ({ node, contextId, ref }) => {
            const { accountKind, ...payment } = PayCycleInputSchema.parse(node.input);
            return ports.settleCycle(contextId, { ...payment, payer: { kind: accountKind, id: ref("account") }, categoryId: node.refs.category ? ref("category") : null });
        },

        CREATE_ONE_TIME_AGREEMENT: async ({ node, contextId, ref }) => {
            const { accountKind, ...data } = OneTimeInputSchema.parse(node.input);
            const accountId = node.refs.account ? ref("account") : null;
            if (accountId !== null) await assertAccountAcceptsEntry(accountKind ?? "WALLET", accountId, contextId);

            const { id: agreementId } = await ports.createAgreementAccount({ ...buildOneTimeAccount(data), contextId, parentId: node.refs.category ? ref("category") : null });
            if (accountId !== null) {
                await ports.saveSettlementRule({ agreementId, destinationBalanceId: accountId, mode: "AUTO", effectiveFrom: data.dueDate });
            }
            // Nada é lançado aqui: a conta nasce com o pagamento (DEC-039).
            return { id: agreementId };
        },
    };
}
