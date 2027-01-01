import { z } from "zod";
import { CivilDateSchema } from "@/lib/schemas/civil-date.schema";
import { idSchema } from "@/lib/schemas/id.schema";
import type { DirectEntryMovement, DirectEntryRecord } from "./direct-entry.schema";

/**
 * Lançamento novo entre duas contas quaisquer, em que o valor sai de uma e entra na outra: provisão,
 * quitação ou transferência (`DIR-DOM-040`). O valor é positivo, em centavos; o sinal nasce do lado
 * (`DIR-DB-023`). Datas civis (`DIR-ARQ-002`).
 */
export const NewEntrySchema = z.object({
    type: z.enum(["ACCRUAL", "SETTLEMENT", "TRANSFER"]),
    /** Conta de onde o valor sai. */
    outOf: idSchema(),
    /** Conta onde o valor entra. */
    into: idSchema(),
    amount: z.number().int().positive(),
    description: z.string().trim().min(1),
    /** Data do caixa. */
    dueDate: CivilDateSchema,
    /** Ciclo ou fatura a que pertence. */
    competenceDate: CivilDateSchema,
});
export type NewEntry = z.infer<typeof NewEntrySchema>;

/** Dispensa de um ciclo: a pessoa confirmou que não houve cobrança (`DIR-DOM-042`). Não move valor nenhum. */
export const CycleWaiverSchema = z.object({
    /** A conta do acordo. */
    balanceId: idSchema(),
    /** O motivo. */
    description: z.string().trim().min(1),
    /** O dia da dispensa. */
    dueDate: CivilDateSchema,
    /** O início do ciclo dispensado. */
    competenceDate: CivilDateSchema,
});
export type CycleWaiver = z.infer<typeof CycleWaiverSchema>;

/** O lançamento pronto para gravar: dois movimentos de soma zero (`DIR-DB-024`) ou, no ajuste, um só (`DIR-DB-028`). */
export type EntryRecord =
    | (Omit<DirectEntryRecord, "type"> & { type: DirectEntryRecord["type"] | NewEntry["type"] })
    | (Omit<DirectEntryRecord, "type" | "movements"> & { type: "ADJUSTMENT"; movements: [DirectEntryMovement] });

/** Lançamento do razão que ainda vale: não é estorno nem foi estornado (`DIR-DB-049`). */
export const LiveEntrySchema = z.object({
    id: idSchema(),
    type: z.enum([
        "DIRECT",
        "TRANSFER",
        "ACCRUAL",
        "CLAIM_OPENING",
        "SETTLEMENT",
        "CLAIM_PAYMENT",
        "CLAIM_RECEIPT",
        "ADJUSTMENT",
        "REVERSAL",
    ]),
    /** Competência ou, sem ela, a data do caixa. */
    competenceDate: CivilDateSchema,
    movements: z.array(z.object({ balanceId: idSchema(), amount: z.number().int() })),
});
export type LiveEntry = z.infer<typeof LiveEntrySchema>;
