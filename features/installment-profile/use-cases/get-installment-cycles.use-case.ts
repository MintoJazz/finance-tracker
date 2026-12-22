import { calculateInstallmentCycleHorizon } from "@/domain/installments/core/installment-schedule";
import { toInstallmentCycle } from "@/domain/installments/core/installment-cycle-item";
import type { InstallmentParcelRecord } from "@/domain/installments/models/installment-records";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { toCivilString } from "@/lib/civil-date";
import { runWithSpaceAccess, type FindSpaceAccess } from "@/lib/server/run-with-space-access";
import type { EntityOption } from "@/types/entity.types";
import { failure, success, type Result } from "@/types/result.types";
import type { Session } from "@/types/session.types";
import type { InstallmentCycleFilters, InstallmentCyclesResult } from "../schemas/search-params.schema";

export type GetInstallmentCyclesDeps = {
    findSpaceAccess: FindSpaceAccess<"canViewBalances">;
    findInstallmentById: (id: number, contextId: number) => Promise<InstallmentSummary | null>;
    listInstallmentParcels: (id: number, contextId: number) => Promise<(InstallmentParcelRecord & { card: EntityOption | null })[]>;
    now?: () => Date;
};

export function makeGetInstallmentCycles({ findSpaceAccess, findInstallmentById, listInstallmentParcels, now = () => new Date() }: GetInstallmentCyclesDeps) {
    return (session: Session, { id, filters }: { id: number; filters?: Partial<InstallmentCycleFilters> }): Promise<Result<InstallmentCyclesResult>> =>
        runWithSpaceAccess(session, { useCase: "GetInstallmentCycles", permission: "canViewBalances", deniedMessage: "Sem permissão para visualizar os parcelamentos deste contexto!" }, findSpaceAccess, async () => {
            const installment = await findInstallmentById(id, session.contextId);
            if (!installment) return failure("Parcelamento não encontrado.");

            const today = now();
            const parcels = await listInstallmentParcels(id, session.contextId);
            const horizon = calculateInstallmentCycleHorizon({
                totalInstallments: installment.totalInstallments,
                nextDueDate: installment.nextDueDate,
                endsAt: installment.endsAt,
                offset: filters?.offset ?? 0,
                today,
            });
            const todayDay = toCivilString(today);
            const cycles = parcels
                .map((parcel, index) => toInstallmentCycle(parcel, index + 1, parcels.length, todayDay))
                .filter((cycle) => cycle.dueDate! >= horizon.from && cycle.dueDate! <= horizon.to);

            return success({ horizon, cycles });
        });
}
