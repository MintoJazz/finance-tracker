import { assertCardAcceptsEntry } from "@/domain/cards/core/card-entry-rule";
import type { CardEntity } from "@/domain/cards/models/card.schema";
import { needsCategoryToPay, planCyclePayment } from "@/domain/cycles/core/plan-cycle-payment";
import type { CycleRange } from "@/domain/cycles/models/cycle-primitives.schema";
import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import { buildLedgerEntry } from "@/domain/movements/core/build-ledger-entry";
import type { EntryRecord } from "@/domain/movements/models/entry.schema";
import { assertWalletAcceptsEntry } from "@/domain/wallets/core/wallet-entry-rule";
import type { WalletEntity } from "@/domain/wallets/models/wallet.schema";
import { toCivilString } from "@/lib/civil-date";
import { DomainError } from "@/lib/domain-error";
import type { LoadCycleToPay } from "./load-cycle-to-pay";

/** As portas já ligadas à transação de quem chama. */
export type SettleCycleTx = {
    lockBalance: (contextId: number, balanceId: number) => Promise<void>;
    loadCycleToPay: LoadCycleToPay;
    findWallet: (id: number, contextId: number) => Promise<WalletEntity | null>;
    findCard: (id: number, contextId: number) => Promise<CardEntity | null>;
    /** A fatura do cartão que contém a data. */
    findInvoicePeriod: (cardId: number, date: string) => Promise<CycleRange | null>;
    createEntry: (contextId: number, entry: EntryRecord) => Promise<{ id: number }>;
    /** Grava a categoria no acordo que ainda não tem. */
    setAgreementCategory: (agreementId: number, contextId: number, categoryId: number) => Promise<void>;
    now?: () => Date;
};

export interface SettleCycleInput {
    cycle: CycleRef;
    /** O restante que a tela mostrava, só para comparar. */
    remaining: number;
    /** Valor da conta, quando ela nasce com o pagamento. */
    total: number;
    amount: number;
    paidOn: string;
    payer: { kind: "WALLET" | "CREDIT"; id: number };
    /** Um dia da fatura escolhida; `null` usa a fatura do dia do pagamento. */
    invoiceOn: string | null;
    /** A subcategoria escolhida ao pagar, só no acordo que ainda não tem uma. */
    categoryId: number | null;
}

/**
 * Grava o pagamento de um ciclo. Só roda dentro de uma transação aberta por quem chama, que já checou
 * o acesso. A trava no acordo põe dois envios em fila, e a comparação do restante recusa o segundo.
 */
export function makeSettleCycle({
    lockBalance,
    loadCycleToPay,
    findWallet,
    findCard,
    findInvoicePeriod,
    createEntry,
    setAgreementCategory,
    now = () => new Date(),
}: SettleCycleTx) {
    return async (contextId: number, { cycle: ref, remaining, total, amount, paidOn, payer, invoiceOn, categoryId }: SettleCycleInput): Promise<{ id: number }> => {
        const today = now();
        await lockBalance(contextId, ref.id);
        const { cycle } = await loadCycleToPay(contextId, ref, today);
        if (cycle.remaining !== remaining) {
            throw new DomainError("Este ciclo mudou enquanto a tela estava aberta. Feche, confira o valor e tente de novo.");
        }

        if (payer.kind === "CREDIT") assertCardAcceptsEntry(await findCard(payer.id, contextId));
        else assertWalletAcceptsEntry(await findWallet(payer.id, contextId));

        const entries = planCyclePayment(
            { ...cycle, categoryId: cycle.categoryId ?? categoryId },
            {
                total,
                amount,
                paidOn,
                payer:
                    payer.kind === "CREDIT"
                        ? { kind: "CREDIT", id: payer.id, invoice: await findInvoicePeriod(payer.id, invoiceOn ?? paidOn) }
                        : { kind: "WALLET", id: payer.id },
            },
            toCivilString(today),
        );

        // A categoria que o acordo ganhou nesse meio tempo não é trocada pela escolhida aqui.
        if (categoryId !== null && !needsCategoryToPay(cycle)) {
            throw new DomainError("Este acordo ganhou uma categoria enquanto a tela estava aberta. Feche e tente de novo.");
        }
        if (categoryId !== null) await setAgreementCategory(ref.id, contextId, categoryId);

        let payment = { id: 0 };
        for (const entry of entries) payment = await createEntry(contextId, buildLedgerEntry(entry));
        // O último é sempre a baixa.
        return payment;
    };
}

export type SettleCycle = ReturnType<typeof makeSettleCycle>;
