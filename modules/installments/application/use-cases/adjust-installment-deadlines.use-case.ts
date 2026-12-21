import type { SessionPayload } from "@/modules/auth/models/session.schema";
import type { AdjustMonthlyDueDayValues } from "@/modules/installments/models/schemas/installment-deadlines.schema";
import type { ISpaceAccessProvider } from "@/modules/space/application/interfaces/space-access-provider.interface";
import { failure, success, type Result } from "@/types/result.types";
import type { IInstallmentUnitOfWork } from "../interfaces/installment-uow.interface";
import {
    InstallmentDomainError,
    InstallmentPolicy,
} from "@/domain/installments/core/installment-errors";
import { planMonthlyDueDayAdjustment } from "@/domain/installments/core/installment-deadlines-plan";

export interface AdjustInstallmentDeadlinesUseCaseDTO {
    session: SessionPayload;
    id: number;
    data: AdjustMonthlyDueDayValues;
}

export interface AdjustInstallmentDeadlinesResult {
    id: number;
    dueDay: number;
    /** Data civil (`YYYY-MM-DD`) a partir da qual o novo dia de vencimento passa a vigorar. */
    effectiveFrom: string;
    affectedCount: number;
    newNextDueDate: string | null;
    newEndsAt: string | null;
}

export class AdjustInstallmentDeadlinesUseCase {
    constructor(
        private readonly unitOfWork: IInstallmentUnitOfWork,
        private readonly getSpaceAccess: ISpaceAccessProvider
    ) {}

    async execute({
        session,
        id,
        data,
    }: AdjustInstallmentDeadlinesUseCaseDTO): Promise<
        Result<AdjustInstallmentDeadlinesResult>
    > {
        try {
            const access = await this.getSpaceAccess.execute(session);
            if (!access.success || !access.data) {
                console.warn(
                    `[AdjustInstallmentDeadlinesUseCase] Acesso negado ao contexto financeiro: partyId=${session.partyId}, contextId=${session.contextId}`
                );
                return failure(access.error ?? "Acesso negado ao contexto financeiro");
            }
            if (!access.data.canManageBalances) {
                console.warn(
                    `[AdjustInstallmentDeadlinesUseCase] Permissão negada para gerenciar parcelamentos: partyId=${session.partyId}, contextId=${session.contextId}`
                );
                return failure(
                    "Sem permissão para gerenciar os parcelamentos deste contexto!"
                );
            }

            const contextId = session.contextId;

            const result = await this.unitOfWork.run(async ({ installmentRepo }) => {
                const existing = await installmentRepo.findByIdAndContextId(
                    id,
                    contextId
                );
                if (!existing) {
                    throw new InstallmentDomainError(
                        "Parcelamento não encontrado.",
                        "INSTALLMENT_NOT_FOUND"
                    );
                }

                InstallmentPolicy.assertNotArchived(existing.isArchived);

                const parcels = await installmentRepo.listParcelsStatus(
                    id,
                    contextId
                );

                const isInvoice = parcels.some(
                    (parcel) => parcel.transferEntryId !== null || parcel.cardId !== null
                );
                InstallmentPolicy.assertCanAdjustDueDay(
                    isInvoice ? "INVOICE" : "MONTHLY"
                );

                const consolidatedParcels = parcels.filter((p) => p.isConsolidated);
                const openParcels = parcels.filter((p) => !p.isConsolidated);

                InstallmentPolicy.assertHasOpenParcels(
                    consolidatedParcels.length,
                    parcels.length
                );

                const firstOpen = openParcels[0];
                const lastParcel = parcels[parcels.length - 1];
                const lastConsolidated =
                    consolidatedParcels.length > 0
                        ? consolidatedParcels[consolidatedParcels.length - 1]
                        : null;

                const preview = planMonthlyDueDayAdjustment({
                    nextDueDate: firstOpen.refDate,
                    endsAt: lastParcel.refDate,
                    openCount: openParcels.length,
                    newDueDay: data.dueDay,
                });

                const effectiveFrom = firstOpen.refDate;
                const newEndsAt = preview.newEndsAt ?? lastParcel.refDate;
                const pruneFutureRulesAfter =
                    lastConsolidated && lastConsolidated.refDate > effectiveFrom
                        ? lastConsolidated.refDate
                        : effectiveFrom;

                const persisted = await installmentRepo.adjustDeadlines({
                    id,
                    contextId,
                    dueDay: data.dueDay,
                    effectiveFrom,
                    newEndsAt,
                    pruneFutureRulesAfter,
                });

                return {
                    id: persisted.id,
                    dueDay: persisted.dueDay,
                    effectiveFrom: persisted.effectiveFrom,
                    affectedCount: preview.affectedCount,
                    newNextDueDate: preview.newNextDueDate,
                    newEndsAt: preview.newEndsAt,
                };
            });

            return success(result);
        } catch (err) {
            if (err instanceof InstallmentDomainError) {
                return failure(err.message);
            }
            console.error(
                "[AdjustInstallmentDeadlinesUseCase] Falha crítica:",
                err
            );
            return failure("Ocorreu um erro interno. Tente novamente mais tarde.");
        }
    }
}
