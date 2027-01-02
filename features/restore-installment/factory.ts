import "server-only";
import { agreementRepository } from "@/domain/agreements/infra/instances";
import { installmentQueries } from "@/domain/installments/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeRestoreInstallment } from "./use-cases/restore-installment.use-case";

export const restoreInstallment = makeRestoreInstallment({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findInstallmentById: installmentQueries.findInstallmentById,
    restoreAccount: agreementRepository.restoreAccount,
});
