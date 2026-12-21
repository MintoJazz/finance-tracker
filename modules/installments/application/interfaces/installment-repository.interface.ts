import type {
    AdjustInstallmentDeadlinesRepositoryDTO,
    AdjustInstallmentDeadlinesRepositoryResult,
    AdjustInstallmentValuesAddItem,
    AdjustInstallmentValuesCancelItem,
    AdjustInstallmentValuesRepositoryDTO,
    AdjustInstallmentValuesRepositoryResult,
    AdjustInstallmentValuesTailPoint,
    AdjustInstallmentValuesUpdateItem,
    ChangeInstallmentCardRepositoryDTO,
    ChangeInstallmentCardRepositoryResult,
    ChangeInstallmentCategoryRepositoryDTO,
    ChangeInstallmentCategoryRepositoryResult,
    CreateInstallmentRepositoryDTO,
    InstallmentCardRecord,
    InstallmentParcelRecord,
    InstallmentParcelStatusRecord,
    InstallmentRecord,
    UpdateInstallmentNameRepositoryDTO,
    UpdateInstallmentNameRepositoryResult,
} from "@/domain/installments/models/installment-records";

// Temporário até a etapa 4: os tipos moram em domain/installments/models.
export type {
    CreateInstallmentRepositoryDTO,
    InstallmentRecord,
    InstallmentParcelStatusRecord,
    InstallmentParcelRecord,
    UpdateInstallmentNameRepositoryDTO,
    UpdateInstallmentNameRepositoryResult,
    ChangeInstallmentCategoryRepositoryDTO,
    ChangeInstallmentCategoryRepositoryResult,
    ChangeInstallmentCardRepositoryDTO,
    ChangeInstallmentCardRepositoryResult,
    AdjustInstallmentValuesUpdateItem,
    AdjustInstallmentValuesCancelItem,
    AdjustInstallmentValuesAddItem,
    AdjustInstallmentValuesTailPoint,
    AdjustInstallmentValuesRepositoryDTO,
    AdjustInstallmentValuesRepositoryResult,
    AdjustInstallmentDeadlinesRepositoryDTO,
    AdjustInstallmentDeadlinesRepositoryResult,
};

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
