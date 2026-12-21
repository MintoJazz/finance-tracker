import type { EntityOption } from "@/types/entity.types";
import { getInstallmentStatus, getRemainingAmount } from "@/domain/installments/core/installment-status";
import type { InstallmentFilters, InstallmentSummary } from "@/domain/installments/models/installment.schema";

export const MOCK_INSTALLMENT_CARDS: EntityOption[] = [
    { id: 1, name: "Nubank", icon: null, color: null },
    { id: 2, name: "Itaú Click", icon: null, color: null },
    { id: 3, name: "Inter Gold", icon: null, color: null },
];

const [NUBANK, ITAU, INTER] = MOCK_INSTALLMENT_CARDS;

export const MOCK_INSTALLMENTS: InstallmentSummary[] = [
    {
        id: 301,
        name: "iPhone 16 Pro 256GB",
        type: "INVOICE",
        totalAmount: 960000,
        installmentAmount: 80000,
        totalInstallments: 12,
        paidInstallments: 5,
        paidAmount: 400000,
        consolidatedInstallments: 5,
        consolidatedAmount: 400000,
        purchaseDate: "2026-06-12",
        nextDueDate: "2026-12-10",
        endsAt: "2027-06-10",
        isOverdue: false,
        isArchived: false,
        card: NUBANK,
        category: { id: 401, parentId: 400, parentName: "Categoria", name: "Eletrônicos", color: "indigo", icon: "smartphone" },
        icon: "smartphone",
        color: "indigo",
    },
    {
        id: 302,
        name: "Geladeira Brastemp Inverse",
        type: "INVOICE",
        totalAmount: 540000,
        installmentAmount: 45000,
        totalInstallments: 12,
        paidInstallments: 9,
        paidAmount: 405000,
        consolidatedInstallments: 10,
        consolidatedAmount: 450000,
        purchaseDate: "2026-02-20",
        nextDueDate: "2026-11-10",
        endsAt: "2027-01-10",
        isOverdue: true,
        isArchived: false,
        card: ITAU,
        category: { id: 402, parentId: 400, parentName: "Categoria", name: "Eletrodomésticos", color: "sky", icon: "refrigerator" },
        icon: "refrigerator",
        color: "sky",
    },
    {
        id: 303,
        name: "Notebook Dell XPS 15",
        type: "INVOICE",
        totalAmount: 1260000,
        installmentAmount: 105000,
        totalInstallments: 12,
        paidInstallments: 2,
        paidAmount: 210000,
        consolidatedInstallments: 2,
        consolidatedAmount: 210000,
        purchaseDate: "2026-09-03",
        nextDueDate: "2026-12-15",
        endsAt: "2027-09-15",
        isOverdue: false,
        isArchived: false,
        card: INTER,
        category: { id: 401, parentId: 400, parentName: "Categoria", name: "Eletrônicos", color: "indigo", icon: "laptop" },
        icon: "laptop",
        color: "indigo",
    },
    {
        id: 304,
        name: "Passagens Aéreas Lisboa",
        type: "INVOICE",
        totalAmount: 720000,
        installmentAmount: 60000,
        totalInstallments: 12,
        paidInstallments: 12,
        paidAmount: 720000,
        consolidatedInstallments: 12,
        consolidatedAmount: 720000,
        purchaseDate: "2025-11-01",
        nextDueDate: null,
        endsAt: "2026-10-05",
        isOverdue: false,
        isArchived: false,
        card: NUBANK,
        category: { id: 403, parentId: 400, parentName: "Categoria", name: "Viagens", color: "cyan", icon: "plane" },
        icon: "plane",
        color: "cyan",
    },
    {
        id: 305,
        name: "Sofá Retrátil 3 Lugares",
        type: "INVOICE",
        totalAmount: 360000,
        installmentAmount: 36000,
        totalInstallments: 10,
        paidInstallments: 6,
        paidAmount: 216000,
        consolidatedInstallments: 6,
        consolidatedAmount: 216000,
        purchaseDate: "2026-05-18",
        nextDueDate: "2026-12-05",
        endsAt: "2027-03-05",
        isOverdue: false,
        isArchived: false,
        card: ITAU,
        category: { id: 404, parentId: 400, parentName: "Categoria", name: "Casa & Decoração", color: "amber", icon: "sofa" },
        icon: "sofa",
        color: "amber",
    },
    {
        id: 306,
        name: "Curso de Especialização UX",
        type: "MONTHLY",
        totalAmount: 480000,
        installmentAmount: 40000,
        totalInstallments: 12,
        paidInstallments: 7,
        paidAmount: 280000,
        consolidatedInstallments: 7,
        consolidatedAmount: 280000,
        purchaseDate: "2026-04-22",
        nextDueDate: "2026-12-22",
        endsAt: "2027-04-22",
        isOverdue: false,
        isArchived: false,
        card: null,
        category: { id: 405, parentId: 400, parentName: "Categoria", name: "Educação", color: "violet", icon: "graduation-cap" },
        icon: "graduation-cap",
        color: "violet",
    },
    {
        id: 307,
        name: "Tratamento Odontológico",
        type: "INVOICE",
        totalAmount: 300000,
        installmentAmount: 25000,
        totalInstallments: 12,
        paidInstallments: 11,
        paidAmount: 275000,
        consolidatedInstallments: 11,
        consolidatedAmount: 275000,
        purchaseDate: "2025-12-15",
        nextDueDate: "2026-12-15",
        endsAt: "2026-12-15",
        isOverdue: false,
        isArchived: false,
        card: INTER,
        category: { id: 406, parentId: 400, parentName: "Categoria", name: "Saúde", color: "rose", icon: "heart-pulse" },
        icon: "heart-pulse",
        color: "rose",
    },
    {
        id: 308,
        name: "Smart TV Samsung 65\"",
        type: "INVOICE",
        totalAmount: 420000,
        installmentAmount: 35000,
        totalInstallments: 12,
        paidInstallments: 12,
        paidAmount: 420000,
        consolidatedInstallments: 12,
        consolidatedAmount: 420000,
        purchaseDate: "2025-10-10",
        nextDueDate: null,
        endsAt: "2026-09-10",
        isOverdue: false,
        isArchived: false,
        card: NUBANK,
        category: { id: 401, parentId: 400, parentName: "Categoria", name: "Eletrônicos", color: "indigo", icon: "tv" },
        icon: "tv",
        color: "indigo",
    },
    {
        id: 309,
        name: "Pneus e Alinhamento",
        type: "INVOICE",
        totalAmount: 240000,
        installmentAmount: 40000,
        totalInstallments: 6,
        paidInstallments: 3,
        paidAmount: 120000,
        consolidatedInstallments: 4,
        consolidatedAmount: 160000,
        purchaseDate: "2026-08-08",
        nextDueDate: "2026-11-08",
        endsAt: "2027-01-08",
        isOverdue: true,
        isArchived: false,
        card: ITAU,
        category: { id: 407, parentId: 400, parentName: "Categoria", name: "Veículo", color: "amber", icon: "car" },
        icon: "car",
        color: "amber",
    },
    {
        id: 310,
        name: "Guarda-roupa Planejado",
        type: "MONTHLY",
        totalAmount: 890000,
        installmentAmount: 89000,
        totalInstallments: 10,
        paidInstallments: 1,
        paidAmount: 89000,
        consolidatedInstallments: 1,
        consolidatedAmount: 89000,
        purchaseDate: "2026-10-20",
        nextDueDate: "2026-12-20",
        endsAt: "2027-08-20",
        isOverdue: false,
        isArchived: false,
        card: null,
        category: { id: 404, parentId: 400, parentName: "Categoria", name: "Casa & Decoração", color: "amber", icon: "armchair" },
        icon: "armchair",
        color: "amber",
    },
    {
        id: 311,
        name: "Bicicleta Elétrica",
        type: "INVOICE",
        totalAmount: 660000,
        installmentAmount: 55000,
        totalInstallments: 12,
        paidInstallments: 4,
        paidAmount: 220000,
        consolidatedInstallments: 4,
        consolidatedAmount: 220000,
        purchaseDate: "2026-07-14",
        nextDueDate: "2026-12-14",
        endsAt: "2027-07-14",
        isOverdue: false,
        isArchived: false,
        card: NUBANK,
        category: { id: 408, parentId: 400, parentName: "Categoria", name: "Lazer & Esportes", color: "emerald", icon: "bike" },
        icon: "bike",
        color: "emerald",
    },
    {
        id: 312,
        name: "Mensalidade Pós-Graduação",
        type: "INVOICE",
        totalAmount: 1800000,
        installmentAmount: 75000,
        totalInstallments: 24,
        paidInstallments: 14,
        paidAmount: 1050000,
        consolidatedInstallments: 14,
        consolidatedAmount: 1050000,
        purchaseDate: "2025-09-30",
        nextDueDate: "2026-12-30",
        endsAt: "2027-09-30",
        isOverdue: false,
        isArchived: false,
        card: INTER,
        category: { id: 405, parentId: 400, parentName: "Categoria", name: "Educação", color: "violet", icon: "graduation-cap" },
        icon: "graduation-cap",
        color: "violet",
    },
];

export function findMockInstallmentById(id: number): InstallmentSummary | null {
    return MOCK_INSTALLMENTS.find((item) => item.id === id) ?? null;
}

/**
 * Aplica filtragem em memória sobre a lista de parcelamentos de acordo com os filtros ativos.
 */
export function filterInstallments(
    items: InstallmentSummary[],
    filters: InstallmentFilters
): InstallmentSummary[] {
    const term = filters.q?.trim().toLowerCase();

    return items.filter((item) => {
        if (filters.status !== "ALL" && getInstallmentStatus(item) !== filters.status) {
            return false;
        }
        if (filters.type && item.type !== filters.type) {
            return false;
        }
        if (filters.cardId && item.card?.id !== filters.cardId) {
            return false;
        }
        if (term) {
            const matchesDescription = item.name.toLowerCase().includes(term);
            const matchesCategory = item.category?.name.toLowerCase().includes(term);
            const matchesCard = item.card?.name.toLowerCase().includes(term);
            if (!matchesDescription && !matchesCategory && !matchesCard) {
                return false;
            }
        }
        return true;
    });
}

export interface InstallmentsSummary {
    /** Saldo devedor total dos parcelamentos em aberto (centavos). */
    remainingAmount: number;
    /** Soma das parcelas que vencem no mês de referência (centavos). */
    monthAmount: number;
    overdueCount: number;
    openCount: number;
}

/** Resumo exibido no topo da listagem. `monthPrefix` no formato `YYYY-MM`. */
export function summarizeInstallments(
    items: InstallmentSummary[],
    monthPrefix: string
): InstallmentsSummary {
    return items.reduce<InstallmentsSummary>(
        (acc, item) => {
            const status = getInstallmentStatus(item);
            if (status === "PAID") return acc;
            acc.openCount += 1;
            acc.remainingAmount += getRemainingAmount(item);
            if (status === "OVERDUE") acc.overdueCount += 1;
            if (item.nextDueDate?.startsWith(monthPrefix)) {
                acc.monthAmount += item.installmentAmount;
            }
            return acc;
        },
        { remainingAmount: 0, monthAmount: 0, overdueCount: 0, openCount: 0 }
    );
}
