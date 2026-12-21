import type { SessionPayload } from "@/modules/auth/models/session.schema";
import type { ISpaceAccessProvider } from "@/modules/space/application/interfaces/space-access-provider.interface";
import type { UpdateInstallmentNameValues } from "@/modules/installments/models/schemas/installment-edit.schema";
import { failure, success, type Result } from "@/types/result.types";
import type { IInstallmentUnitOfWork } from "../interfaces/installment-uow.interface";
import {
    InstallmentDomainError,
    InstallmentPolicy,
} from "@/domain/installments/core/installment-errors";

export interface UpdateInstallmentNameUseCaseDTO {
    session: SessionPayload;
    id: number;
    data: UpdateInstallmentNameValues;
}

export interface UpdateInstallmentNameResult {
    id: number;
    name: string;
    updatedEntriesCount: number;
}

export class UpdateInstallmentNameUseCase {
    constructor(
        private readonly unitOfWork: IInstallmentUnitOfWork,
        private readonly getSpaceAccess: ISpaceAccessProvider
    ) {}

    async execute({
        session,
        id,
        data,
    }: UpdateInstallmentNameUseCaseDTO): Promise<Result<UpdateInstallmentNameResult>> {
        try {
            const access = await this.getSpaceAccess.execute(session);
            if (!access.success || !access.data) {
                return failure(access.error ?? "Acesso negado ao contexto financeiro");
            }
            if (!access.data.canManageBalances) {
                return failure(
                    "Sem permissão para gerenciar os parcelamentos deste contexto!"
                );
            }

            const contextId = session.contextId;

            const updated = await this.unitOfWork.run(async ({ installmentRepo }) => {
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

                return installmentRepo.updateName({
                    id,
                    contextId,
                    oldName: existing.name,
                    newName: data.name,
                    syncEntryDescriptions: data.syncEntryDescriptions,
                });
            });

            return success(updated);
        } catch (err) {
            if (err instanceof InstallmentDomainError) {
                return failure(err.message);
            }
            console.error("[UpdateInstallmentNameUseCase] Falha crítica:", err);
            return failure("Ocorreu um erro interno. Tente novamente mais tarde.");
        }
    }
}
