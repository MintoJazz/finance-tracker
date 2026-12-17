import type {
    MovementListItem,
    MovementStatement,
    MovementTypeOption,
} from "@/domain/movements/models/movement-list-item.schema";

/**
 * Extratos de exemplo para o playground, já no contrato `MovementListItem`: é o que os mappers
 * de carteira e de cartão produziriam a partir dessas movimentações (DIR-FE-022).
 */

const WALLET_ITEMS: MovementListItem[] = [
    {
        id: 1001,
        entryId: 101,
        date: "2026-11-10",
        title: "Salário Mensal - Tech Corp",
        kind: "INCOME",
        typeLabel: "Receita",
        effect: "increase",
        favorable: true,
        amount: 850000,
        isReversed: false,
        links: [
            {
                type: "CATEGORY",
                label: "Categoria",
                target: { id: 1, name: "Salário & Renda", icon: "briefcase", color: "emerald" },
                period: null,
            },
        ]
    },
    {
        id: 1002,
        entryId: 102,
        date: "2026-11-09",
        title: "Supermercado Pão de Açúcar",
        kind: "EXPENSE",
        typeLabel: "Despesa",
        effect: "decrease",
        favorable: false,
        amount: 43250,
        isReversed: false,
        links: [
            {
                type: "CATEGORY",
                label: "Categoria",
                target: { id: 2, name: "Alimentação & Mercado", icon: "shopping-cart", color: "orange" },
                period: null,
            },
        ]
    },
    {
        id: 1003,
        entryId: 103,
        date: "2026-11-08",
        title: "Transferência para NuConta",
        kind: "TRANSFER",
        typeLabel: "Transferência",
        effect: "decrease",
        favorable: false,
        amount: 150000,
        isReversed: false,
        links: [
            {
                type: "RESERVE",
                label: "Reserva de destino",
                target: { id: 2, name: "NuConta Reserva", icon: null, color: null },
                period: null,
            },
        ]
    },
    {
        id: 1004,
        entryId: 104,
        date: "2026-11-07",
        title: "TED Recebida do Itaú",
        kind: "TRANSFER",
        typeLabel: "Transferência",
        effect: "increase",
        favorable: true,
        amount: 50000,
        isReversed: false,
        links: [
            {
                type: "WALLET",
                label: "Carteira de origem",
                target: { id: 3, name: "Itaú Corrente", icon: null, color: null },
                period: null,
            },
        ]
    },
    {
        id: 1005,
        entryId: 105,
        date: "2026-11-05",
        title: "Aporte Reserva de Emergência",
        kind: "TRANSFER",
        typeLabel: "Transferência",
        effect: "decrease",
        favorable: false,
        amount: 80000,
        isReversed: false,
        links: [
            {
                type: "RESERVE",
                label: "Reserva de destino",
                target: { id: 4, name: "Reserva Meta 2026", icon: null, color: null },
                period: null,
            },
        ]
    },
    {
        id: 1006,
        entryId: 106,
        date: "2026-11-03",
        title: "Pagamento Fatura Nubank Out/26",
        kind: "SETTLEMENT",
        typeLabel: "Pagamento",
        effect: "decrease",
        favorable: false,
        amount: 234050,
        isReversed: false,
        links: [
            {
                type: "CREDIT",
                label: "Fatura",
                target: { id: 10, name: "Nubank Ultravioleta", icon: null, color: null },
                period: { from: "2026-10-06", to: "2026-11-05" },
            },
        ]
    },
    {
        id: 1007,
        entryId: 107,
        date: "2026-11-02",
        title: "Quitação Aluguel Apto 402",
        kind: "SETTLEMENT",
        typeLabel: "Pagamento",
        effect: "decrease",
        favorable: false,
        amount: 280000,
        isReversed: false,
        links: [
            {
                type: "PAYABLE",
                label: "Conta a pagar",
                target: { id: 15, name: "Aluguel Vila Mariana", icon: null, color: null },
                period: null,
            },
        ]
    },
    {
        id: 1010,
        entryId: 110,
        date: "2026-11-02",
        title: "Recebimento Almoço de Diego",
        kind: "RECEIPT",
        typeLabel: "Recebimento",
        effect: "increase",
        favorable: true,
        amount: 15000,
        isReversed: false,
        links: [
            {
                type: "RECEIVABLE",
                label: "Conta a receber",
                target: { id: 16, name: "Cobrança Almoço Diego", icon: null, color: null },
                period: null,
            },
        ]
    },
    {
        id: 1008,
        entryId: 108,
        date: "2026-11-01",
        title: "Ajuste de Saldo Reconciliação Bancária",
        kind: "ADJUSTMENT",
        typeLabel: "Ajuste",
        effect: "increase",
        favorable: true,
        amount: 1250,
        isReversed: false,
        links: []
    },
    {
        id: 1009,
        entryId: 109,
        date: "2026-10-28",
        title: "Compra Cancelada Mercado Livre",
        kind: "EXPENSE",
        typeLabel: "Despesa",
        effect: "decrease",
        favorable: false,
        amount: 19990,
        isReversed: true,
        links: [
            {
                type: "CATEGORY",
                label: "Categoria",
                target: { id: 5, name: "Compras & Casa", icon: "tag", color: "slate" },
                period: null,
            },
        ]
    }
];

const WALLET_TYPE_OPTIONS: MovementTypeOption[] = [
    {
        value: "INCOME",
        label: "Receita"
    },
    {
        value: "EXPENSE",
        label: "Despesa"
    },
    {
        value: "TRANSFER",
        label: "Transferência"
    },
    {
        value: "SETTLEMENT",
        label: "Pagamento"
    },
    {
        value: "RECEIPT",
        label: "Recebimento"
    },
    {
        value: "ADJUSTMENT",
        label: "Ajuste"
    },
    {
        value: "REVERSAL",
        label: "Estorno"
    }
];

const CARD_ITEMS: MovementListItem[] = [
    {
        id: 2001,
        entryId: 201,
        date: "2026-11-11",
        title: "iFood - Almoço de Domingo",
        kind: "PURCHASE",
        typeLabel: "Compra",
        effect: "increase",
        favorable: false,
        amount: 6890,
        isReversed: false,
        links: [
            {
                type: "CATEGORY",
                label: "Categoria",
                target: { id: 2, name: "Restaurantes & Delivery", icon: "utensils", color: "amber" },
                period: null,
            },
        ]
    },
    {
        id: 2002,
        entryId: 202,
        date: "2026-11-10",
        title: "Uber - Deslocamento Reunião",
        kind: "PURCHASE",
        typeLabel: "Compra",
        effect: "increase",
        favorable: false,
        amount: 3450,
        isReversed: false,
        links: [
            {
                type: "CATEGORY",
                label: "Categoria",
                target: { id: 6, name: "Transporte Urbano", icon: "car", color: "blue" },
                period: null,
            },
        ]
    },
    {
        id: 2003,
        entryId: 203,
        date: "2026-11-09",
        title: "Passagens Aéreas LATAM (3x)",
        kind: "PURCHASE",
        typeLabel: "Compra",
        effect: "increase",
        favorable: false,
        amount: 112000,
        isReversed: false,
        links: [
            {
                type: "CATEGORY",
                label: "Categoria",
                target: { id: 7, name: "Viagens & Hospedagem", icon: "plane", color: "sky" },
                period: null,
            },
        ]
    },
    {
        id: 2004,
        entryId: 204,
        date: "2026-11-05",
        title: "Pagamento de Fatura Recebido",
        kind: "SETTLEMENT",
        typeLabel: "Pagamento de fatura",
        effect: "decrease",
        favorable: true,
        amount: 234050,
        isReversed: false,
        links: [
            {
                type: "WALLET",
                label: "Pago com",
                target: { id: 1, name: "Carteira Itaú Principal", icon: null, color: null },
                period: null,
            },
        ]
    },
    {
        id: 2005,
        entryId: 205,
        date: "2026-11-02",
        title: "Estorno de Compra em Duplicidade",
        kind: "REVERSAL",
        typeLabel: "Estorno",
        effect: "decrease",
        favorable: true,
        amount: 12000,
        isReversed: true,
        links: [
            {
                type: "CATEGORY",
                label: "Categoria",
                target: { id: 2, name: "Restaurantes", icon: "utensils", color: "amber" },
                period: null,
            },
        ]
    },
    {
        id: 2006,
        entryId: 206,
        date: "2026-11-01",
        title: "Crédito Desconto Fidelidade",
        kind: "ADJUSTMENT",
        typeLabel: "Ajuste",
        effect: "decrease",
        favorable: true,
        amount: 5000,
        isReversed: false,
        links: []
    },
    {
        id: 2007,
        entryId: 207,
        date: "2026-10-30",
        title: "Spotify Premium",
        kind: "PURCHASE",
        typeLabel: "Compra",
        effect: "increase",
        favorable: false,
        amount: 3490,
        isReversed: false,
        links: [
            {
                type: "CATEGORY",
                label: "Categoria",
                target: { id: 8, name: "Assinaturas & Serviços", icon: "music", color: "emerald" },
                period: null,
            },
        ]
    },
    {
        id: 2008,
        entryId: 208,
        date: "2026-10-28",
        title: "Droga Raia - Medicamentos",
        kind: "PURCHASE",
        typeLabel: "Compra",
        effect: "increase",
        favorable: false,
        amount: 8750,
        isReversed: false,
        links: [
            {
                type: "CATEGORY",
                label: "Categoria",
                target: { id: 9, name: "Saúde & Farmácia", icon: "heart", color: "rose" },
                period: null,
            },
        ]
    },
    {
        id: 2009,
        entryId: 209,
        date: "2026-10-25",
        title: "Posto Shell - Abastecimento",
        kind: "PURCHASE",
        typeLabel: "Compra",
        effect: "increase",
        favorable: false,
        amount: 22000,
        isReversed: false,
        links: [
            {
                type: "CATEGORY",
                label: "Categoria",
                target: { id: 6, name: "Transporte Urbano", icon: "car", color: "blue" },
                period: null,
            },
        ]
    },
    {
        id: 2010,
        entryId: 210,
        date: "2026-10-22",
        title: "Livraria Cultura - Livros Técnicos",
        kind: "PURCHASE",
        typeLabel: "Compra",
        effect: "increase",
        favorable: false,
        amount: 14500,
        isReversed: false,
        links: [
            {
                type: "CATEGORY",
                label: "Categoria",
                target: { id: 10, name: "Educação & Livros", icon: "book-open", color: "indigo" },
                period: null,
            },
        ]
    },
    {
        id: 2011,
        entryId: 211,
        date: "2026-10-20",
        title: "Restaurante Fasano",
        kind: "PURCHASE",
        typeLabel: "Compra",
        effect: "increase",
        favorable: false,
        amount: 38000,
        isReversed: false,
        links: [
            {
                type: "CATEGORY",
                label: "Categoria",
                target: { id: 2, name: "Restaurantes & Delivery", icon: "utensils", color: "amber" },
                period: null,
            },
        ]
    },
    {
        id: 2012,
        entryId: 212,
        date: "2026-10-18",
        title: "Padaria Bella Paulista",
        kind: "PURCHASE",
        typeLabel: "Compra",
        effect: "increase",
        favorable: false,
        amount: 4200,
        isReversed: false,
        links: [
            {
                type: "CATEGORY",
                label: "Categoria",
                target: { id: 2, name: "Restaurantes & Delivery", icon: "utensils", color: "amber" },
                period: null,
            },
        ]
    }
];

const CARD_TYPE_OPTIONS: MovementTypeOption[] = [
    {
        value: "PURCHASE",
        label: "Compra"
    },
    {
        value: "SETTLEMENT",
        label: "Pagamento de fatura"
    },
    {
        value: "TRANSFER",
        label: "Transferência"
    },
    {
        value: "ADJUSTMENT",
        label: "Ajuste"
    },
    {
        value: "REVERSAL",
        label: "Estorno"
    }
];

function toStatement(items: MovementListItem[], typeOptions: MovementTypeOption[]): MovementStatement {
    return {
        page: { data: items, total: items.length, pageIndex: 0, pageSize: items.length, pageCount: 1 },
        typeOptions,
    };
}

export const MOCK_WALLET_STATEMENT = toStatement(WALLET_ITEMS, WALLET_TYPE_OPTIONS);
export const MOCK_CARD_STATEMENT = toStatement(CARD_ITEMS, CARD_TYPE_OPTIONS);
