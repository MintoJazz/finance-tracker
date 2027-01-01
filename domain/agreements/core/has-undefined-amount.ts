/**
 * Ciclo de conta a pagar ou a receber sem número para mostrar: nada foi lançado e o contrato não tem valor
 * definido (`DEC-042`). Não vale para a fatura, que nunca tem previsto.
 */
export const hasUndefinedAmount = ({ movementsCount, expectedAmount }: { movementsCount: number; expectedAmount: number }): boolean =>
    movementsCount === 0 && expectedAmount === 0;
