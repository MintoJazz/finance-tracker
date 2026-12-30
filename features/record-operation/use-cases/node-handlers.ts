import { assertCardAcceptsEntry } from "@/domain/cards/core/card-entry-rule";
import type { CardEntity } from "@/domain/cards/models/card.schema";
import type { CategoryClassificationValues } from "@/domain/categories/models/category-classification.schema";
import { CycleRefSchema, type CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import { buildDirectEntry } from "@/domain/movements/core/build-direct-entry";
import { DirectEntryNatureSchema, type DirectEntryRecord } from "@/domain/movements/models/direct-entry.schema";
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
};

/** As portas dos donos que os handlers usam, já ligadas à transação da operação. */
export type NodePorts = {
    findWallet: (id: number, contextId: number) => Promise<WalletEntity | null>;
    findCard: (id: number, contextId: number) => Promise<CardEntity | null>;
    resolveSubcategoryId: (contextId: number, data: CategoryClassificationValues) => Promise<number>;
    createEntry: (contextId: number, entry: DirectEntryRecord) => Promise<{ id: number }>;
    /** O ciclo do cartão que contém a data (`cycles`); `null` quando o cartão não tem ciclo nela. */
    findCyclePeriod: (contextId: number, cardId: number, date: string) => Promise<{ from: string; to: string } | null>;
    /** Grava o pagamento de um ciclo (`pay-cycle`), com a trava e as conferências dele. */
    settleCycle: (contextId: number, payment: CyclePaymentRequest) => Promise<{ id: number }>;
};

const EntryInputSchema = z.object({
    nature: DirectEntryNatureSchema,
    accountKind: AccountKindSchema,
    amount: z.number(),
    description: z.string(),
    dueDate: CivilDateSchema,
    competenceDate: CivilDateSchema.nullable(),
    competenceCycleOfAccount: z.boolean(),
});

const PayCycleInputSchema = z.object({
    cycle: CycleRefSchema,
    remaining: z.number(),
    total: z.number(),
    amount: z.number(),
    paidOn: CivilDateSchema,
    accountKind: AccountKindSchema,
});

/**
 * O registro de handlers: uma linha por tipo de nó, ligando o nó à porta de escrita do dono. O
 * servidor confere a conta pelo dono (tipo, espaço, arquivamento) e a contrapartida pela
 * classificação; nada vem confiado do cliente.
 */
export function makeNodeHandlers(ports: NodePorts): NodeHandlers {
    return {
        RESOLVE_CLASSIFICATION: async ({ node, contextId }) => ({
            id: await ports.resolveSubcategoryId(contextId, node.input as CategoryClassificationValues),
        }),

        CREATE_DIRECT_ENTRY: async ({ node, contextId, ref }) => {
            const input = EntryInputSchema.parse(node.input);
            const accountId = ref("account");

            if (input.accountKind === "CREDIT") assertCardAcceptsEntry(await ports.findCard(accountId, contextId));
            else assertWalletAcceptsEntry(await ports.findWallet(accountId, contextId));

            // A fatura vale pelo ciclo que o servidor calcula para o cartão, não pelo que veio do cliente.
            let competenceDate = input.competenceDate;
            if (input.competenceCycleOfAccount) {
                const period = competenceDate ? await ports.findCyclePeriod(contextId, accountId, competenceDate) : null;
                if (!period) throw new DomainError("Fatura não encontrada para este cartão. Escolha outra fatura.");
                competenceDate = period.from;
            }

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
            return ports.settleCycle(contextId, { ...payment, payer: { kind: accountKind, id: ref("account") } });
        },
    };
}
