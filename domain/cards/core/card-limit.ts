/** Uso do limite de um cartão. Valores em centavos. */

/** @param netAmount soma dos lançamentos com sinal: compra é negativa, pagamento é positivo. */
export function cardBalance(limit: number, netAmount: number) {
    // Limite usado é a dívida líquida; saldo a favor não aumenta o limite
    const usedLimit = Math.max(0, -netAmount);
    return { usedLimit, availableLimit: Math.max(0, limit - usedLimit) };
}

const HIGH_USAGE_PERCENTAGE = 85;

export function limitUsage(limit: number, usedLimit: number) {
    const percentage = limit > 0 ? Math.min(100, Math.max(0, Math.round((usedLimit / limit) * 100))) : 0;
    return { percentage, isHighUsage: percentage >= HIGH_USAGE_PERCENTAGE };
}
