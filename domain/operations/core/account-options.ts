import type { CardSummary } from "@/domain/cards/models/card.schema";
import type { WalletSummary } from "@/domain/wallets/models/wallet.schema";
import type { AccountOption } from "../models/operation-options.schema";

/**
 * As contas que recebem lançamento, numa lista só: carteiras (com o saldo) e cartões (com o limite
 * disponível), por nome. O saldo e o limite chegam prontos dos donos; aqui não se calcula nada.
 */
export function toAccountOptions(wallets: readonly WalletSummary[], cards: readonly CardSummary[]): AccountOption[] {
    const fromWallet = ({ id, name, icon, color, amount }: WalletSummary): AccountOption => ({ id, name, icon, color, kind: "WALLET", subtitle: "Carteira", balance: amount });
    const fromCard = ({ id, name, icon, color, availableLimit }: CardSummary): AccountOption => ({ id, name, icon, color, kind: "CREDIT", subtitle: "Cartão de crédito", balance: availableLimit });

    return [...wallets.map(fromWallet), ...cards.map(fromCard)].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}
