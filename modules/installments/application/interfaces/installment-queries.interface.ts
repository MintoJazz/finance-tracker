import type { EntityOption } from "@/types/entity.types";
import type { InstallmentParcelRecord } from "./installment-repository.interface";
import type {
    InstallmentFilters,
    InstallmentSummary,
} from "@/domain/installments/models/installment.schema";

export interface IInstallmentQueries {
    /** Lista os parcelamentos de um contexto financeiro, com filtros opcionais. */
    listInstallmentsByContextId(
        contextId: number,
        filter?: InstallmentFilters
    ): Promise<InstallmentSummary[]>;

    /** Busca um parcelamento pelo seu balanceId e contextId. */
    findInstallmentById(
        balanceId: number,
        contextId: number
    ): Promise<InstallmentSummary | null>;
}

export interface IInstallmentParcelQueries {
    /** Parcelas em ordem de referência, com o cartão de cada uma (nulo no mês a mês). */
    listInstallmentParcels(
        balanceId: number,
        contextId: number
    ): Promise<(InstallmentParcelRecord & { card: EntityOption | null })[]>;
}
