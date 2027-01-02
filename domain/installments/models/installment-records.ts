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
    /** Em fatura: o dia da compra no mês da parcela, quando não é `date`, que a põe na fatura certa. */
    purchaseDate?: string;
    /** Valor da parcela, em centavos. */
    amount: number;
}

export interface CreateInstallmentRepositoryDTO {
    contextId: number;
    name: string;
    type: InstallmentType;
    /** Subcategoria do parcelamento (`Balance.parentId`); só o mês a mês pode nascer sem uma. */
    subcategoryId: number | null;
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
    /** `null`: a parcela mês a mês que ainda não foi lançada, e existe só pelo contrato (`DEC-045`). */
    accrualEntryId: number | null;
    transferEntryId: number | null;
    cardId: number | null;
    /** Data de referência da parcela (`YYYY-MM-DD`). */
    refDate: string;
    amount: number;
    isPaid: boolean;
    isConsolidated: boolean;
    /** Valor já pago da parcela no mês a mês, em centavos (0 em fatura). */
    settledAmount: number;
}

/** A parcela com o que só a leitura mostra: vencimento, janela do ciclo e o valor do contrato. */
export interface InstallmentParcelRecord extends InstallmentParcelStatusRecord {
    /** Vencimento efetivo (`YYYY-MM-DD`): o da fatura em que caiu, ou o da regra do mês a mês. */
    dueDate: string;
    windowFrom: string;
    windowTo: string;
    /** O que o contrato diz que a parcela vale; `null` em fatura, em que só o lançamento conta. */
    contractAmount: number | null;
}

/** A fatura de um cartão em que uma parcela caiu. */
export interface InstallmentInvoiceWindow {
    cardId: number;
    from: string;
    to: string;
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
    /** `null`: parcela sem lançamento, que muda só no contrato. */
    accrualEntryId: number | null;
    transferEntryId: number | null;
    newAmount: number;
    description: string;
}

export interface AdjustInstallmentValuesCancelItem {
    accrualEntryId: number | null;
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
}

export interface AdjustInstallmentValuesRepositoryResult {
    id: number;
    updatedCount: number;
    addedCount: number;
    cancelledCount: number;
}

