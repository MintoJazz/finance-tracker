import { toCardInvoiceCycle } from "@/domain/cycles/core/card-invoice-cycle";
import type { AggregateCyclesParams, CycleRuleRecord, FindCycleRulesInWindowParams } from "@/domain/cycles/core/cycle.types";
import { CycleWindowEngine } from "@/domain/cycles/core/cycle-window.engine";
import { resolveCycleHorizon } from "@/domain/cycles/core/resolve-cycle-horizon";
import type { CycleOption } from "@/domain/cycles/models/cycle-option.schema";
import { civilToLocalMidnight, utcDateToCivil } from "@/lib/civil-date";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { CardInvoices, CardInvoicesInput } from "../schemas/card-invoices.schema";

export type GetCardInvoicesDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    findCycleRulesInWindow: (params: FindCycleRulesInWindowParams) => Promise<CycleRuleRecord[]>;
    aggregateCycleOptions: (params: AggregateCyclesParams) => Promise<CycleOption[]>;
    now?: () => Date;
};

/** As faturas de um cartão num ano (com as futuras ainda vazias), já como itens de lista de ciclos. */
export function makeGetCardInvoices({ findSpaceAccess, findCycleRulesInWindow, aggregateCycleOptions, now = () => new Date() }: GetCardInvoicesDeps) {
    return (session: Session, { cardId, offset }: CardInvoicesInput): Promise<Result<CardInvoices>> =>
        runWithSpaceAccess(session, { useCase: "GetCardInvoices", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar as faturas deste contexto!" }, findSpaceAccess, async () => {
            const today = now();
            const { from, to, horizon } = resolveCycleHorizon({ agreement: { frequency: "MONTHLY" }, filters: { offset }, today });

            const rules = await findCycleRulesInWindow({ agreementId: cardId, contextId: session.contextId, from, to });
            if (rules.length === 0) return failure("Nenhuma regra de fechamento e vencimento encontrada para este cartão.");

            const windows = CycleWindowEngine.generateWindows({
                agreement: { frequency: "MONTHLY", interval: 1, startsAt: civilToLocalMidnight(utcDateToCivil(rules[0].effectiveFrom)), endsAt: null },
                rules,
                window: { from, to },
                anchorMode: "DUE_DATE",
            });
            if (windows.length === 0) return success({ horizon, invoices: [] });

            const options = await aggregateCycleOptions({ balanceId: cardId, contextId: session.contextId, balanceType: "CREDIT", windows, today, isOnce: false, includeProjected: true });
            return success({ horizon, invoices: options.map(toCardInvoiceCycle) });
        });
}
