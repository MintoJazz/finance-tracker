import { addMonths, endOfMonth, getDaysInMonth, setDate, startOfMonth, subMonths } from "date-fns";
import {
    addCivilDays,
    civilToLocalNoon,
    toCivilString,
} from "@/lib/civil-date";
import type { MacroHorizonInfo } from "@/modules/cycles/models/cycle-horizon.schema";
import type { CycleListItem } from "@/modules/cycles/models/cycle-list-item.schema";
import { failure, success, type Result } from "@/types/result.types";
import { splitInstallmentAmounts } from "../../application/services/installment-schedule.calculator";
import type { GetInstallmentByIdUseCase } from "../../application/use-cases/get-installment-by-id.use-case";
import type {
    GetInstallmentCyclesInput,
    InstallmentCyclesResult,
} from "../../models/schemas/installment-cycles.schema";
import type { InstallmentSummary } from "../../models/schemas/installment-item.schema";

// Simplificações do mock: as primeiras parcelas são as pagas, todas caem no cartão atual
// e toda fatura fecha 7 dias antes de vencer.
const DAYS_FROM_CLOSING_TO_DUE = 7;

/** Parcelas do parcelamento real, para a lista bater com o cabeçalho e o card lateral. */
export class MockGetInstallmentCyclesUseCase {
    constructor(private readonly getInstallmentById: Pick<GetInstallmentByIdUseCase, "execute">) {}

    async execute(input: GetInstallmentCyclesInput): Promise<Result<InstallmentCyclesResult>> {
        const { session, balanceId, filters, today = new Date() } = input;
        const { success: found, data, error } = await this.getInstallmentById.execute({
            session,
            balanceId,
        });
        if (!found || !data) return failure(error ?? "Parcelamento não encontrado.");

        return success(generateMockInstallmentCycles(data, filters?.offset ?? 0, today));
    }
}

export function generateMockInstallmentCycles(
    installment: InstallmentSummary,
    offset: number,
    today: Date
): InstallmentCyclesResult {
    const parcels = buildParcels(installment, toCivilString(today));
    const offsets = parcels.map((parcel) => yearOf(parcel) - today.getFullYear());
    const first = offsets[0] ?? 0;
    const last = offsets.at(-1) ?? 0;
    const current = Math.min(Math.max(offset, first), last);
    const year = today.getFullYear() + current;

    const horizon: MacroHorizonInfo = {
        label: String(year),
        offset: current,
        canPrev: current > first,
        canNext: current < last,
        prevOffset: Math.max(current - 1, first),
        nextOffset: Math.min(current + 1, last),
        hasPagination: first !== last,
    };

    return { horizon, cycles: parcels.filter((parcel) => yearOf(parcel) === year) };
}

type Parcel = CycleListItem & { dueDate: string };

const yearOf = (parcel: Parcel) => Number(parcel.dueDate.slice(0, 4));

function buildParcels(installment: InstallmentSummary, today: string): Parcel[] {
    const { totalInstallments: total, paidInstallments, endsAt, card } = installment;
    if (total === 0 || !endsAt) return [];

    const amounts = [
        ...split(installment.paidAmount, paidInstallments),
        ...split(installment.totalAmount - installment.paidAmount, total - paidInstallments),
    ];

    return amounts.map((amount, index) => {
        const dueDate = dueDateOf(installment, endsAt, total - 1 - index);
        // Em fatura, o período da parcela é o mês da compra; a fatura dela vence depois.
        const month =
            card && installment.purchaseDate
                ? addMonths(civilToLocalNoon(installment.purchaseDate), index)
                : civilToLocalNoon(dueDate);
        const isPaid = index < paidInstallments;

        const base = {
            from: toCivilString(startOfMonth(month)),
            to: toCivilString(endOfMonth(month)),
            dueDate,
            title: `Parcela ${index + 1} de ${total}`,
            amount,
        };

        if (card) {
            return {
                ...base,
                status: isPaid ? "PAID" : dueDate < today ? "OVERDUE" : "TRANSFERRED",
                paid: null,
                transferred: null,
                remaining: 0,
                links: [
                    { type: "CREDIT", label: "Fatura", target: card, period: invoicePeriod(dueDate) },
                ],
            };
        }

        return {
            ...base,
            status: isPaid ? "PAID" : dueDate < today ? "OVERDUE" : "PENDING",
            paid: isPaid ? amount : 0,
            transferred: null,
            remaining: isPaid ? 0 : amount,
            links: [],
        };
    });
}

function split(total: number, count: number): number[] {
    return total > 0 && count > 0
        ? splitInstallmentAmounts(total, count)
        : Array<number>(count).fill(0);
}

/** Conta os meses para trás a partir do término; o dia 31 não se perde se o término cair em mês curto. */
function dueDateOf(installment: InstallmentSummary, endsAt: string, monthsToEnd: number): string {
    const dayOf = (date: string | null) => (date ? Number(date.slice(8)) : 0);
    const day = Math.max(dayOf(endsAt), dayOf(installment.nextDueDate));
    const month = subMonths(startOfMonth(civilToLocalNoon(endsAt)), monthsToEnd);
    return toCivilString(setDate(month, Math.min(day, getDaysInMonth(month))));
}

function invoicePeriod(dueDate: string) {
    const to = addCivilDays(dueDate, -DAYS_FROM_CLOSING_TO_DUE);
    const previousClosing = toCivilString(subMonths(civilToLocalNoon(to), 1));
    return { from: addCivilDays(previousClosing, 1), to };
}
