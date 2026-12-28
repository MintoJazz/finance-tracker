import { z } from "zod";
import type { CycleStatus } from "@/domain/cycles/models/cycle-primitives.schema";

/** Precisa de atenção, a vencer e concluídos. */
export const PlannerGroupSchema = z.enum(["ATTENTION", "UPCOMING", "DONE"]);

export type PlannerGroup = z.infer<typeof PlannerGroupSchema>;

/**
 * O grupo sai só da situação, por isso não viaja no contrato: a tela o usa para agrupar, e a leitura,
 * para filtrar. O que está em `DONE` não pode ser simulado.
 */
export const PLANNER_GROUP_BY_STATUS: Record<CycleStatus, PlannerGroup> = {
    OVERDUE: "ATTENTION",
    UNRECORDED: "ATTENTION",
    PROJECTED: "UPCOMING",
    OPEN: "UPCOMING",
    PENDING: "UPCOMING",
    PARTIAL: "UPCOMING",
    PAID: "DONE",
    SETTLED: "DONE",
    WAIVED: "DONE",
    TRANSFERRED: "DONE",
};
