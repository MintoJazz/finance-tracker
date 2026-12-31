import type { PaymentMethodRef } from "@/domain/agreements/models/payment-method.schema";
import { assertCardAcceptsEntry } from "@/domain/cards/core/card-entry-rule";
import type { CardEntity } from "@/domain/cards/models/card.schema";
import type { DirectEntryNature } from "@/domain/movements/models/direct-entry.schema";
import { assertWalletAcceptsEntry } from "@/domain/wallets/core/wallet-entry-rule";
import type { WalletEntity } from "@/domain/wallets/models/wallet.schema";
import { DomainError } from "@/lib/domain-error";

/** As buscas de que o use case precisa para achar a conta escolhida. */
export type PaymentMethodPorts = {
    findWallet: (id: number, contextId: number) => Promise<WalletEntity | null>;
    findCard: (id: number, contextId: number) => Promise<CardEntity | null>;
};

/**
 * O meio de pagamento de um acordo precisa existir no espaço e estar ativo; receber num cartão não
 * existe. `account` é a conta achada pelo tipo pedido, ou `null`.
 */
export function assertPaymentMethod(nature: DirectEntryNature, { kind }: PaymentMethodRef, account: WalletEntity | CardEntity | null): void {
    if (kind === "WALLET") assertWalletAcceptsEntry(account);
    else if (nature === "RECEIVE") throw new DomainError("Uma conta a receber não pode ser recebida num cartão.");
    else assertCardAcceptsEntry(account);
}
