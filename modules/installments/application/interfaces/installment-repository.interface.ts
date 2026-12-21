import type { InstallmentType } from "@/domain/installments/models/installment.schema";
import type { InstallmentCardRecord } from "@/domain/installments/core/installment-errors";
import type { InstallmentScheduleItem } from "@/domain/installments/core/installment-schedule";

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
    cardId: number | null;
    /** Data de referência da parcela (`YYYY-MM-DD`). */
    refDate: string;
    amount: number;
    isPaid: boolean;
    isConsolidated: boolean;
}

/** A parcela com o que só a leitura mostra: vencimento, janela do ciclo e quanto já foi pago. */
export interface InstallmentParcelRecord extends InstallmentParcelStatusRecord {
    /** Vencimento efetivo (`YYYY-MM-DD`): o da fatura em que caiu, ou o da regra do mês a mês. */
    dueDate: string;
    windowFrom: string;
    windowTo: string;
    /** Valor já pago da parcela no mês a mês, em centavos (0 em fatura). */
    settledAmount: number;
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

export interface AdjustInstallmentValuesUpdateItem {
    accrualEntryId: number;
    transferEntryId: number | null;
    newAmount: number;
    description: string;
}

export interface AdjustInstallmentValuesCancelItem {
    accrualEntryId: number;
    transferEntryId: number | null;
}

export interface AdjustInstallmentValuesAddItem {
    /** Data civil da nova parcela (`YYYY-MM-DD`). */
    date: string;
    amount: number;
    description: string;
}

export interface AdjustInstallmentValuesTailPoint {
    /** Data civil da parcela em aberto (`YYYY-MM-DD`). */
    date: string;
    amount: number;
}

export interface AdjustInstallmentValuesRepositoryDTO {
    id: number;
    contextId: number;
    /** Subcategoria padrão (`Balance.parentId`) usada nas novas parcelas adicionadas. */
    subcategoryId: number | null;
    /** Cartão ativo das parcelas em aberto (`INVOICE`), ou `null` no mês a mês. */
    cardId: number | null;
    updates: AdjustInstallmentValuesUpdateItem[];
    cancellations: AdjustInstallmentValuesCancelItem[];
    additions: AdjustInstallmentValuesAddItem[];
    /** Nova data final do `Agreement` (`YYYY-MM-DD`), correspondente à última parcela ativa. */
    newEndsAt: string;
    /** Valores alvo de cada parcela em aberto (em ordem), para manter `AgreementAmountEntry` sincronizado. */
    openTailAmounts: AdjustInstallmentValuesTailPoint[];
}

export interface AdjustInstallmentValuesRepositoryResult {
    id: number;
    updatedCount: number;
    addedCount: number;
    cancelledCount: number;
}

export interface AdjustInstallmentDeadlinesRepositoryDTO {
    id: number;
    contextId: number;
    dueDay: number;
    /** Data civil da 1ª parcela em aberto (`YYYY-MM-DD`), usada como `CycleRule.effectiveFrom`. */
    effectiveFrom: string;
    /** Nova data final do `Agreement` (`YYYY-MM-DD`), já com clamp para meses curtos. */
    newEndsAt: string;
    /** Remove regras futuras da cauda aberta estritamente após esta data civil (`YYYY-MM-DD`). */
    pruneFutureRulesAfter: string;
}

export interface AdjustInstallmentDeadlinesRepositoryResult {
    id: number;
    dueDay: number;
    effectiveFrom: string;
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

    /**
     * Reconcilia valores e quantidade da cauda em aberto de forma append-only:
     * estorna (`REVERSAL`) parcelas alteradas/canceladas, cria novos `ACCRUAL`/`TRANSFER`
     * e sincroniza `Agreement.endsAt` e `AgreementAmountEntry`.
     */
    adjustValues(
        data: AdjustInstallmentValuesRepositoryDTO
    ): Promise<AdjustInstallmentValuesRepositoryResult>;

    /**
     * Versiona a `CycleRule` do parcelamento mês a mês a partir da 1ª parcela em aberto
     * (`DIR-DB-018`) e sincroniza `Agreement.endsAt`, preservando regras históricas e o ledger.
     */
    adjustDeadlines(
        data: AdjustInstallmentDeadlinesRepositoryDTO
    ): Promise<AdjustInstallmentDeadlinesRepositoryResult>;
}
