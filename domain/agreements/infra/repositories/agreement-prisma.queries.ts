import { toCivilString, utcDateToCivil } from "@/lib/civil-date";
import type { DbClient } from "@/lib/server/db-client";
import { prisma } from "@/lib/server/prisma";
import type { EntityOption } from "@/types/entity.types";
import {
    AgreementAccountTypeSchema,
    type AgreementAccount,
    type SettlementLink,
} from "../../models/agreement-account.schema";

const nodeSelect = {
    id: true,
    name: true,
    balanceType: true,
    parentId: true,
    appearance: { select: { icon: true, color: true } },
};

interface Node {
    id: number;
    name: string;
    balanceType: string;
    parentId: number | null;
    appearance: { icon: string | null; color: string | null } | null;
}

/** Leituras do contrato comuns a todo tipo de conta que tem um. */
export class AgreementPrismaQueries {
    constructor(private readonly db: DbClient = prisma) {}

    /** Contas com contrato, inclusive as desligadas e as terminadas. As arquivadas só vêm a pedido. */
    listAgreementAccounts = async (contextId: number, { includeArchived = false }: { includeArchived?: boolean } = {}): Promise<AgreementAccount[]> => {
        const [rows, nodes] = await Promise.all([
            this.db.balance.findMany({
                where: {
                    contextId,
                    ...(includeArchived ? {} : { removedAt: null }),
                    balanceType: { in: [...AgreementAccountTypeSchema.options] },
                    agreement: { isNot: null },
                },
                select: { ...nodeSelect, removedAt: true, agreement: { include: { rules: { orderBy: { effectiveFrom: "asc" } } } } },
                orderBy: { id: "asc" },
            }),
            // De onde sai a categoria. Inclui arquivadas: a conta continua classificada nelas.
            this.db.balance.findMany({
                where: { contextId, balanceType: { in: ["CATEGORY", "PAYABLE", "RECEIVABLE"] } },
                select: nodeSelect,
            }),
        ]);
        const nodeById = new Map<number, Node>(nodes.map((node) => [node.id, node]));

        return rows.flatMap(({ agreement, ...row }) => {
            if (!agreement) return [];
            const category = findCategory(row, nodeById);
            return [
                {
                    id: row.id,
                    name: row.name,
                    // Aparência efetiva: a própria ou a da categoria (DIR-ARQ-015).
                    icon: row.appearance?.icon ?? category?.icon ?? null,
                    color: row.appearance?.color ?? category?.color ?? null,
                    type: AgreementAccountTypeSchema.parse(row.balanceType),
                    isEnabled: agreement.isActive,
                    isArchived: row.removedAt !== null,
                    createdAt: toCivilString(agreement.createdAt),
                    contract: {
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
                    },
                    category,
                },
            ];
        });
    };

    /**
     * Vínculos de baixa vigentes das contas, nos dois sentidos (DIR-DB-050): a versão mais recente de cada
     * contrato, como em `findSettlementRule`. As contas pedidas são filtradas pelo espaço; a outra ponta
     * pode ser de outro espaço, e dela só saem o tipo e o espaço.
     */
    listSettlementLinks = async (balanceIds: number[], contextId: number): Promise<SettlementLink[]> => {
        if (balanceIds.length === 0) return [];
        const own = { id: { in: balanceIds }, contextId };
        const account = { select: { id: true, contextId: true, balanceType: true } };

        const agreements = await this.db.agreement.findMany({
            where: { OR: [{ balance: own }, { settlementRules: { some: { destination: own } } }] },
            select: {
                balance: account,
                settlementRules: {
                    orderBy: { effectiveFrom: "desc" },
                    take: 1,
                    select: { mode: true, destination: account },
                },
            },
            orderBy: { balanceId: "asc" },
        });

        const asked = new Set(balanceIds);
        const isOwn = (balance: { id: number; contextId: number }) => balance.contextId === contextId && asked.has(balance.id);
        const toOther = (balance: { id: number; contextId: number; balanceType: SettlementLink["other"]["type"] }) => ({
            balanceId: balance.id,
            contextId: balance.contextId,
            type: balance.balanceType,
        });

        return agreements.flatMap(({ balance: owner, settlementRules: [rule] }): SettlementLink[] => {
            if (!rule) return [];
            const { mode, destination } = rule;
            return [
                ...(isOwn(owner) ? [{ balanceId: owner.id, direction: "OUT" as const, mode, other: toOther(destination) }] : []),
                ...(isOwn(destination) ? [{ balanceId: destination.id, direction: "IN" as const, mode, other: toOther(owner) }] : []),
            ];
        });
    };
}

/** Sobe pelos pais até a primeira categoria: no repasse, o pai é outra conta (DIR-DB-043). */
function findCategory(row: Node, nodeById: Map<number, Node>): EntityOption | null {
    const visited = new Set<number>([row.id]);
    let node = row.parentId === null ? undefined : nodeById.get(row.parentId);
    while (node && node.balanceType !== "CATEGORY" && !visited.has(node.id)) {
        visited.add(node.id);
        node = node.parentId === null ? undefined : nodeById.get(node.parentId);
    }
    if (node?.balanceType !== "CATEGORY") return null;

    const root = node.parentId === null ? undefined : nodeById.get(node.parentId);
    return {
        id: node.id,
        name: node.name,
        icon: node.appearance?.icon ?? root?.appearance?.icon ?? null,
        color: node.appearance?.color ?? root?.appearance?.color ?? null,
    };
}
