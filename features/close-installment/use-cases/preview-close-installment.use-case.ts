import { planInstallmentClose } from "@/domain/installments/core/installment-close-plan";
import { InstallmentDomainError, InstallmentPolicy } from "@/domain/installments/core/installment-errors";
import type { InstallmentClosePreview } from "@/domain/installments/models/installment-close.schema";
import type { InstallmentParcelRecord, InstallmentRecord } from "@/domain/installments/models/installment-records";
import { toCivilString } from "@/lib/civil-date";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import { success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { CloseInstallmentInput } from "../schemas/close-installment.schema";

export type PreviewCloseInstallmentDeps = {
    findSpaceAccess: FindSpaceAccess<"canManageBalances">;
    findByIdAndContextId: (id: number, contextId: number) => Promise<InstallmentRecord | null>;
    listParcelsStatus: (id: number, contextId: number) => Promise<InstallmentParcelRecord[]>;
    now?: () => Date;
};

/** O que encerrar vai manter e cancelar, pelo mesmo plano da gravação, para a confirmação. */
export function makePreviewCloseInstallment({ findSpaceAccess, findByIdAndContextId, listParcelsStatus, now = () => new Date() }: PreviewCloseInstallmentDeps) {
    return (session: Session, { id }: CloseInstallmentInput): Promise<Result<InstallmentClosePreview>> =>
        runWithSpaceAccess(session, { useCase: "PreviewCloseInstallment", permission: "canManageBalances", deniedMessage: "Sem permissão para gerenciar os parcelamentos deste contexto!" }, findSpaceAccess, async () => {
            const installment = await findByIdAndContextId(id, session.contextId);
            if (!installment) throw new InstallmentDomainError("Parcelamento não encontrado.", "INSTALLMENT_NOT_FOUND");
            InstallmentPolicy.assertNotArchived(installment.isArchived);

            const parcels = await listParcelsStatus(id, session.contextId);
            return success(planInstallmentClose({ parcels, name: installment.name, today: toCivilString(now()) }).preview);
        });
}
