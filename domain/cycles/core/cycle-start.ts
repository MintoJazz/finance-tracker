import type { CycleBalanceType } from "@/domain/cycles/models/cycle-primitives.schema";

/** Antes de qualquer fatura que alguém vá abrir; as janelas pedidas é que limitam quantos ciclos são gerados. */
const NO_START = new Date(1900, 0, 1);

/**
 * De quando em diante a conta tem ciclos. O cartão não tem primeira fatura (`DIR-DOM-043`): o dia do cadastro não
 * limita nada, e antes do primeiro prazo valem os dias dele. As outras contas começam com o contrato.
 */
export const resolveCycleStart = (balanceType: CycleBalanceType, startsAt: Date): Date => (balanceType === "CREDIT" ? NO_START : startsAt);
