import "server-only";
import { installmentQueries } from "@/domain/installments/infra/instances";
import { contextMemberQueries } from "@/domain/space/infra/instances";
import { makeGetInstallment } from "./use-cases/get-installment.use-case";
import { makeGetInstallmentCycles } from "./use-cases/get-installment-cycles.use-case";

export const getInstallment = makeGetInstallment({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findInstallmentById: installmentQueries.findInstallmentById,
});

export const getInstallmentCycles = makeGetInstallmentCycles({
    findSpaceAccess: contextMemberQueries.findSpaceAccess,
    findInstallmentById: installmentQueries.findInstallmentById,
    listInstallmentParcels: installmentQueries.listInstallmentParcels,
});
