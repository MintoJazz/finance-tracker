import type { SessionPayload } from "@/modules/auth/models/session.schema";
import type { ChangeInstallmentCardValues } from "@/modules/installments/models/schemas/installment-card.schema";
import type { ISpaceAccessProvider } from "@/modules/space/application/interfaces/space-access-provider.interface";
import { failure, success, type Result } from "@/types/result.types";
import type { IInstallmentUnitOfWork } from "../interfaces/installment-uow.interface";
import {
    InstallmentDomainError,
    InstallmentPolicy,
} from "@/domain/installments/core/installment-errors";

export interface ChangeInstallmentCardUseCaseDTO {
    session: SessionPayload;
    id: number;
    data: ChangeInstallmentCardValues;
}

export interface ChangeInstallmentCardResult {
    id: number;
    cardId: number;
    updatedEntriesCount: number;
}

export class ChangeInstallmentCardUseCase {
    constructor(
        private readonly unitOfWork: IInstallmentUnitOfWork,
        private readonly getSpaceAccess: ISpaceAccessProvider
    ) {}

    async execute({
        session,
        id,
        data,
    }: ChangeInstallmentCardUseCaseDTO): Promise<
        Result<ChangeInstallmentCardResult>
    > {
        try {
            const access = await this.getSpaceAccess.execute(session);
            if (!access.success || !access.data) {
                console.warn(
                    `[ChangeInstallmentCardUseCase] Acesso negado ao contexto financeiro: partyId=${session.partyId}, contextId=${session.contextId}`
                );
                return failure(access.error ?? "Acesso negado ao contexto financeiro");
            }
            if (!access.data.canManageBalances) {
                console.warn(
                    `[ChangeInstallmentCardUseCase] Permissão negada para gerenciar parcelamentos: partyId=${session.partyId}, contextId=${session.contextId}`
                );
                return failure(
                    "Sem permissão para gerenciar os parcelamentos deste contexto!"
                );
            }

            const contextId = session.contextId;

            const updated = await this.unitOfWork.run(async ({ agreementRepo, installmentRepo }) => {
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

                const card = await installmentRepo.findCardById(
                    contextId,
                    data.cardId
                );
                InstallmentPolicy.validateCard(card);

                const parcels = await installmentRepo.listParcelsStatus(
                    id,
                    contextId
                );

                const hasCardTransfer = parcels.some(
                    (parcel) => parcel.transferEntryId !== null
                );
                InstallmentPolicy.assertCanChangeCard(
                    hasCardTransfer ? "INVOICE" : "MONTHLY"
                );

                const openParcels = parcels.filter((parcel) => !parcel.isConsolidated);
                InstallmentPolicy.assertHasOpenParcels(
                    parcels.length - openParcels.length,
                    parcels.length
                );

                const openTransferEntryIds = openParcels
                    .map((parcel) => parcel.transferEntryId)
                    .filter((entryId): entryId is number => entryId !== null);

                if (openTransferEntryIds.length === 0) {
                    throw new InstallmentDomainError(
                        "Nenhuma parcela em aberto vinculada a cartão encontrada.",
                        "NO_OPEN_CARD_PARCELS"
                    );
                }

                const changed = await installmentRepo.changeCard({
                    id,
                    contextId,
                    cardId: data.cardId,
                    transferEntryIds: openTransferEntryIds,
                });

                // Nova versão da regra de baixa a partir da 1ª parcela em aberto (DIR-DB-050)
                if (changed.updatedEntriesCount > 0) {
                    await agreementRepo.saveSettlementRule({
                        agreementId: id,
                        destinationBalanceId: data.cardId,
                        mode: "AUTO",
                        effectiveFrom: openParcels[0].refDate,
                    });
                }

                return changed;
            });

            return success(updated);
        } catch (err) {
            if (err instanceof InstallmentDomainError) {
                return failure(err.message);
            }
            console.error("[ChangeInstallmentCardUseCase] Falha crítica:", err);
            return failure("Ocorreu um erro interno. Tente novamente mais tarde.");
        }
    }
}
