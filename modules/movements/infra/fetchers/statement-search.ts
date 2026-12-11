import type { MovementWhereInput } from "@/prisma/generated/prisma/models";
import type { MovementEntryType } from "@/modules/movements/models/movement-entry.schema";

/** Condição Prisma de um tipo de lançamento, relativa à conta exibida. */
export type StatementTypeFilter = (balanceId: number) => MovementWhereInput;

/**
 * Como um contexto busca o próprio extrato. Cada `*StatementPrismaQueries` declara a sua e a
 * entrega ao fetcher; o fetcher não conhece contexto nenhum (DIR-ARQ-013).
 */
export interface StatementSearch {
    /** Data do filtro de período: caixa (`dueDate`) ou competência (com fallback para `dueDate`). */
    readonly dateBasis: "cash" | "competence";
    /** Tipos que este extrato sabe filtrar. As chaves são também as opções do filtro de tipos. */
    readonly typeFilters: Readonly<Partial<Record<MovementEntryType, StatementTypeFilter>>>;
}

/** Condições dos tipos pedidos (combinadas com OR). Tipos que o contexto não declara são ignorados. */
export function toTypeConditions(
    search: StatementSearch,
    balanceId: number,
    types: readonly MovementEntryType[]
): MovementWhereInput[] {
    return types.flatMap((type) => {
        const filter = search.typeFilters[type];
        return filter ? [filter(balanceId)] : [];
    });
}

/** Tipos que o contexto declara, na ordem da declaração. */
export function searchableTypes(search: StatementSearch): MovementEntryType[] {
    return Object.keys(search.typeFilters) as MovementEntryType[];
}
