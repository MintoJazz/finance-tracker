import type { CycleStatus } from "@/modules/cycles/models/cycle-primitives.schema";

/** O que o ciclo de destino precisa informar sobre a dívida que recebeu. */
export interface TransferDestinationCycle {
    status: CycleStatus;
    remainingAmount: number;
}

/**
 * Situação de um ciclo cuja dívida foi transferida (`DIR-DOM-037`): transferir não paga, então a
 * situação acompanha o ciclo da conta de destino. Só a situação muda; os valores continuam os do ciclo.
 */
export class CycleTransferStatusPolicy {
    /**
     * @param destinations Um item por destino; `null` é destino sem ciclo resolvido
     * (sem contrato ou fora do contexto), que mantém o ciclo como transferido.
     */
    static resolve(
        destinations: (TransferDestinationCycle | null)[]
    ): Extract<CycleStatus, "PAID" | "OVERDUE" | "TRANSFERRED"> {
        if (destinations.some((d) => d?.status === "OVERDUE")) return "OVERDUE";
        if (destinations.length > 0 && destinations.every((d) => this.isSettled(d))) return "PAID";
        return "TRANSFERRED";
    }

    /**
     * Situações a buscar para atender a um filtro: um ciclo Pago ou Atrasado pode sair da agregação
     * como Transferido e só mudar depois de consultado o destino.
     */
    static expandFilter(statuses: CycleStatus[] | undefined): CycleStatus[] | undefined {
        if (!statuses || statuses.includes("TRANSFERRED")) return statuses;
        return statuses.includes("PAID") || statuses.includes("OVERDUE")
            ? [...statuses, "TRANSFERRED"]
            : statuses;
    }

    /** Destino que também transferiu a dívida tem restante zero, mas ela segue em aberto adiante. */
    private static isSettled(destination: TransferDestinationCycle | null): boolean {
        return (
            destination !== null &&
            destination.remainingAmount === 0 &&
            destination.status !== "TRANSFERRED"
        );
    }
}
