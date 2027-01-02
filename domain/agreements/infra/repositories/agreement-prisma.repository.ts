import { civilToLocalNoon, civilToUtcDate, toCivilString, utcDateToCivil } from "@/lib/civil-date";
import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import type { buildNewAgreement } from "../../core/new-agreement";
import type { AgreementContract, NewSettlementRuleVersion, SettlementRuleVersion } from "../../models/agreement.schema";

export interface NewAmountEntry {
    agreementId: number;
    /** Variação (delta) em centavos; o valor vigente é a soma das linhas. */
    delta: number;
    effectiveAt: Date;
    reason: string;
}

export interface NewAgreementAccount {
    contextId: number;
    name: string;
    type: "PAYABLE" | "RECEIVABLE";
    /** A subcategoria da conta; `null` enquanto ela não foi escolhida. */
    parentId: number | null;
    agreement: ReturnType<typeof buildNewAgreement>;
}

export interface NewRuleVersion {
    agreementId: number;
    /** Dia civil em que passa a valer. */
    effectiveFrom: string;
    dueDay: number;
    dueMonth: number | null;
    closingDay: number | null;
    closingMonth: number | null;
}

/**
 * O contrato não sabe quem o usa: quem chama já leu a conta pelo dono, no próprio contexto, e
 * grava na mesma transação em que leu.
 */
export class AgreementPrismaRepository {
    constructor(private readonly db: DbClient = prisma) {}

    /** Conta a pagar ou a receber com o contrato, a regra e o valor inicial numa escrita só. */
    createAccount = async ({ contextId, name, type, parentId, agreement }: NewAgreementAccount): Promise<{ id: number }> =>
        this.db.balance.create({
            data: { contextId, name, balanceType: type, parentId, agreement: { create: agreement } },
            select: { id: true },
        });

    /** Arquiva a conta; o contrato e o razão ficam como estão. */
    archiveAccount = async (balanceId: number, contextId: number): Promise<void> => {
        await this.db.balance.update({ where: { id: balanceId, contextId }, data: { removedAt: new Date() }, select: { id: true } });
    };

    /** Traz de volta a conta arquivada. */
    restoreAccount = async (balanceId: number, contextId: number): Promise<void> => {
        await this.db.balance.update({ where: { id: balanceId, contextId }, data: { removedAt: null }, select: { id: true } });
    };

    /** Nome e subcategoria da conta. */
    updateAccount = async (balanceId: number, contextId: number, { name, parentId }: Pick<NewAgreementAccount, "name" | "parentId">): Promise<void> => {
        await this.db.balance.update({ where: { id: balanceId, contextId }, data: { name, parentId }, select: { id: true } });
    };

    /** Dá a subcategoria à conta. */
    setCategory = async (balanceId: number, contextId: number, parentId: number): Promise<void> => {
        await this.db.balance.update({ where: { id: balanceId, contextId }, data: { parentId }, select: { id: true } });
    };

    /**
     * Leva o contrato de vencimento único para outro dia: começo, fim, prazo, valores e meio de pagamento.
     * Ele tem uma regra só, então não há versão anterior a preservar.
     */
    moveOneTime = async (agreementId: number, dueDate: string): Promise<void> => {
        const day = civilToUtcDate(dueDate);
        await this.db.agreement.update({
            where: { balanceId: agreementId, frequency: "ONCE" },
            data: { startsAt: day, endsAt: day },
            select: { balanceId: true },
        });
        await this.db.cycleRule.updateMany({ where: { agreementId }, data: { effectiveFrom: day, dueDay: Number(dueDate.slice(8)) } });
        await this.db.agreementAmountEntry.updateMany({ where: { agreementId }, data: { effectiveAt: civilToLocalNoon(dueDate) } });
        await this.db.settlementRule.updateMany({ where: { agreementId }, data: { effectiveFrom: day } });
    };

    findContract = async (balanceId: number, contextId: number): Promise<AgreementContract | null> => {
        const agreement = await this.db.agreement.findFirst({
            where: { balanceId, balance: { contextId } },
            include: {
                rules: { orderBy: { effectiveFrom: "asc" } },
                amountEntries: { orderBy: { effectiveAt: "asc" } },
            },
        });
        if (!agreement) return null;

        return {
            balanceId,
            frequency: agreement.frequency,
            interval: agreement.interval,
            startsAt: utcDateToCivil(agreement.startsAt),
            endsAt: agreement.endsAt ? utcDateToCivil(agreement.endsAt) : null,
            rules: agreement.rules.map((rule) => ({
                id: rule.id,
                dueDay: rule.dueDay,
                dueMonth: rule.dueMonth,
                closingDay: rule.closingDay,
                closingMonth: rule.closingMonth,
                effectiveFrom: utcDateToCivil(rule.effectiveFrom),
            })),
            amountEntries: agreement.amountEntries.map((entry) => ({
                amount: entry.amount,
                effectiveAt: toCivilString(entry.effectiveAt),
            })),
        };
    };

    addAmountEntry = async ({ agreementId, delta, effectiveAt, reason }: NewAmountEntry): Promise<void> => {
        await this.db.agreementAmountEntry.create({
            data: { agreementId, amount: delta, effectiveAt, reason },
        });
    };

    /** Uma regra por (contrato, dia de vigência): no mesmo dia, atualiza (DIR-DB-018). */
    saveRule = async ({ agreementId, effectiveFrom, ...days }: NewRuleVersion): Promise<void> => {
        const day = civilToUtcDate(effectiveFrom);
        await this.db.cycleRule.upsert({
            where: { agreementId_effectiveFrom: { agreementId, effectiveFrom: day } },
            create: { agreementId, effectiveFrom: day, ...days },
            update: days,
        });
    };

    /** Versões que começam depois de `after` eram intenção sobre um período refeito e saem. */
    deleteRulesAfter = async (agreementId: number, after: string): Promise<void> => {
        await this.db.cycleRule.deleteMany({ where: { agreementId, effectiveFrom: { gt: civilToUtcDate(after) } } });
    };

    updateEndsAt = async (agreementId: number, endsAt: string): Promise<void> => {
        await this.db.agreement.update({
            where: { balanceId: agreementId },
            data: { endsAt: civilToUtcDate(endsAt) },
            select: { balanceId: true },
        });
    };

    /** A regra de baixa mais recente: o destino vigente do que ainda está em aberto (DIR-DB-050). */
    findSettlementRule = async (agreementId: number, contextId: number): Promise<SettlementRuleVersion | null> => {
        const rule = await this.db.settlementRule.findFirst({
            where: { agreementId, agreement: { balance: { contextId } } },
            orderBy: { effectiveFrom: "desc" },
            include: { destination: { select: { balanceType: true } } },
        });
        if (!rule) return null;

        return {
            agreementId,
            destinationBalanceId: rule.destinationBalanceId,
            destinationType: rule.destination.balanceType,
            mode: rule.mode,
            effectiveFrom: utcDateToCivil(rule.effectiveFrom),
        };
    };

    /**
     * Regra de baixa (DIR-DB-050): vale de `effectiveFrom` em diante. Versões posteriores eram
     * intenção sobre o mesmo período e saem; o que já aconteceu fica no razão.
     */
    saveSettlementRule = async ({
        agreementId,
        effectiveFrom,
        ...destination
    }: NewSettlementRuleVersion): Promise<void> => {
        const day = civilToUtcDate(effectiveFrom);
        await this.db.settlementRule.deleteMany({ where: { agreementId, effectiveFrom: { gt: day } } });
        await this.db.settlementRule.upsert({
            where: { agreementId_effectiveFrom: { agreementId, effectiveFrom: day } },
            create: { agreementId, effectiveFrom: day, ...destination },
            update: destination,
        });
    };

    /** Tira o meio de pagamento do acordo; o que já foi pago fica no razão. */
    deleteSettlementRules = async (agreementId: number): Promise<void> => {
        await this.db.settlementRule.deleteMany({ where: { agreementId } });
    };
}
