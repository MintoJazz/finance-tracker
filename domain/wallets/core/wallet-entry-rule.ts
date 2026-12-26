import { DomainError } from "@/lib/domain-error";
import type { WalletEntity } from "@/domain/wallets/models/wallet.schema";

export class WalletDomainError extends DomainError {
    constructor(
        message: string,
        public readonly code: string,
    ) {
        super(message);
    }
}

/**
 * A carteira aceita lançamento quando existe no espaço (a busca já é só de carteiras) e está ativa
 * (`DIR-DB-011`). Devolve a própria carteira, para o use case encadear.
 */
export function assertWalletAcceptsEntry(wallet: WalletEntity | null): WalletEntity {
    if (!wallet) throw new WalletDomainError("Carteira não encontrada.", "WALLET_NOT_FOUND");
    if (wallet.isArchived) throw new WalletDomainError("A carteira selecionada está arquivada.", "WALLET_ARCHIVED");
    return wallet;
}
