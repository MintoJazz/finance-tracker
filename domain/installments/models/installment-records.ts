import type { InstallmentType } from "./installment.schema";

/** Balance do cartão lido para validação. */
export interface InstallmentCardRecord {
    id: number;
    balanceType: string;
    isArchived: boolean;
}

export interface InstallmentScheduleItem {
    /** Posição da parcela (1..N). */
    number: number;
    /** Data civil da parcela (YYYY-MM-DD): compra/vencimento da 1ª, depois mês a mês. */
    date: string;
    /** Valor da parcela, em centavos. */
    amount: number;
}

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
