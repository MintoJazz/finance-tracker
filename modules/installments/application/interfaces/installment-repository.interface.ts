import type { InstallmentType } from "../../models/schemas/installment-item.schema";
import type { InstallmentCardRecord } from "../policies/installment.policy";
import type { InstallmentScheduleItem } from "../services/installment-schedule.calculator";

export interface CreateInstallmentRepositoryDTO {
    contextId: number;
    name: string;
    type: InstallmentType;
    /** Subcategoria padrão do parcelamento (`Balance.parentId`). */
    subcategoryId: number;
    /** Cartão da fatura; obrigatório quando `type` é `INVOICE`, nulo no mês a mês. */
    cardId: number | null;
    schedule: InstallmentScheduleItem[];
}

export interface InstallmentRecord {
    id: number;
    name: string;
    parentId: number | null;
    isArchived: boolean;
}

export interface InstallmentParcelStatusRecord {
    accrualEntryId: number;
    transferEntryId: number | null;
    /** Data de referência da parcela (`YYYY-MM-DD`). */
    refDate: string;
    amount: number;
    isPaid: boolean;
    isConsolidated: boolean;
}

export interface UpdateInstallmentNameRepositoryDTO {
    id: number;
    contextId: number;
    oldName: string;
    newName: string;
    syncEntryDescriptions: boolean;
}

export interface UpdateInstallmentNameRepositoryResult {
    id: number;
    name: string;
    updatedEntriesCount: number;
}

export interface ChangeInstallmentCategoryRepositoryDTO {
    id: number;
    contextId: number;
    subcategoryId: number;
    /** IDs dos `Entry` `ACCRUAL` a reclassificar, ou `"ALL"` para todos os `ACCRUAL` ativos. */
    accrualEntryIds: number[] | "ALL";
}

export interface ChangeInstallmentCategoryRepositoryResult {
    id: number;
    subcategoryId: number;
    updatedEntriesCount: number;
}

export interface ChangeInstallmentCardRepositoryDTO {
    id: number;
    contextId: number;
    cardId: number;
    /** IDs dos `Entry` `TRANSFER` ativos das parcelas em aberto a migrar para o novo cartão. */
    transferEntryIds: number[];
}

export interface ChangeInstallmentCardRepositoryResult {
    id: number;
    cardId: number;
    updatedEntriesCount: number;
}

export interface IInstallmentRepository {
    /**
     * Cria o Balance `INSTALLMENT` (Agreement finito, CycleRule e valor da parcela) e os lançamentos
     * de cada parcela. Deve rodar numa única transação (ver `IInstallmentUnitOfWork`).
     */
    create(data: CreateInstallmentRepositoryDTO): Promise<{ id: number; name: string }>;

    /** Balance do cartão pelo id dentro do contexto (qualquer tipo), para validação. */
    findCardById(contextId: number, cardId: number): Promise<InstallmentCardRecord | null>;

    /** Busca o Balance `INSTALLMENT` pelo id dentro do contexto, para validações de mutação. */
    findByIdAndContextId(id: number, contextId: number): Promise<InstallmentRecord | null>;

    /**
     * Lista cada parcela ativa do parcelamento com seus `entryId`s e flags `isPaid` / `isConsolidated`,
     * seguindo exatamente a mesma regra de `vw_installment_summary`.
     */
    listParcelsStatus(
        installmentId: number,
        contextId: number
    ): Promise<InstallmentParcelStatusRecord[]>;

    /** Atualiza `Balance.name` e, opcionalmente, sincroniza `Entry.description` nos `ACCRUAL`/`TRANSFER` ativos. */
    updateName(
        data: UpdateInstallmentNameRepositoryDTO
    ): Promise<UpdateInstallmentNameRepositoryResult>;

    /** Atualiza `Balance.parentId` e reclassifica a perna `CATEGORY` nos `ACCRUAL` indicados. */
    changeCategory(
        data: ChangeInstallmentCategoryRepositoryDTO
    ): Promise<ChangeInstallmentCategoryRepositoryResult>;

    /**
     * Migra os `TRANSFER` das parcelas em aberto para o novo cartão de forma append-only:
     * estorna (`REVERSAL`) o `TRANSFER` original e cria novo `TRANSFER` para `cardId`.
     */
    changeCard(
        data: ChangeInstallmentCardRepositoryDTO
    ): Promise<ChangeInstallmentCardRepositoryResult>;
}
