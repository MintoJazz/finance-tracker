/**
 * Soma dos lançamentos por conta (DIR-DB-025), sem os estornados nem os estornos (DIR-DB-049).
 * Devolve o valor com sinal e não sabe o que a conta é: quem chama interpreta (carteira lê como
 * saldo; cartão, como dívida quando negativo).
 */
export interface IBalanceAmountQueries {
    /** Toda conta pedida vem no resultado; sem lançamentos, vale 0. */
    sumByBalance(balanceIds: number[]): Promise<Map<number, number>>;
}
