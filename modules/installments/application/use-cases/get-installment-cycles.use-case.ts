import { toCivilString } from "@/lib/civil-date";
import { failure, success, type Result } from "@/types/result.types";
import type {
    GetInstallmentCyclesInput,
    InstallmentCyclesResult,
} from "../../models/schemas/installment-cycles.schema";
import type { IInstallmentParcelQueries } from "../interfaces/installment-queries.interface";
import { calculateInstallmentCycleHorizon } from "@/domain/installments/core/installment-schedule";
import { toInstallmentCycle } from "../services/to-installment-cycle";
import type { GetInstallmentByIdUseCase } from "./get-installment-by-id.use-case";

export class GetInstallmentCyclesUseCase {
    constructor(
        private readonly getInstallmentById: Pick<GetInstallmentByIdUseCase, "execute">,
        private readonly queries: IInstallmentParcelQueries
    ) {}

    async execute(input: GetInstallmentCyclesInput): Promise<Result<InstallmentCyclesResult>> {
        const { session, balanceId, filters, today = new Date() } = input;
        const found = await this.getInstallmentById.execute({ session, balanceId });
        if (!found.success || !found.data) {
            return failure(found.error ?? "Parcelamento não encontrado.");
        }

        try {
            const installment = found.data;
            const parcels = await this.queries.listInstallmentParcels(balanceId, session.contextId);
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
        } catch (error) {
            console.error("[GetInstallmentCyclesUseCase] Falha crítica:", error);
            return failure("Ocorreu um erro interno ao carregar as parcelas. Tente novamente mais tarde.");
        }
    }
}
