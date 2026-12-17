export type WalletBalanceSign = "positive" | "negative" | "zero";

/** Sinal do saldo em centavos. Saldo negativo é um estado válido da carteira (DIR-DOM-011). */
export function getWalletBalanceSign(amount: number): WalletBalanceSign {
    if (amount > 0) return "positive";
    if (amount < 0) return "negative";
    return "zero";
}
