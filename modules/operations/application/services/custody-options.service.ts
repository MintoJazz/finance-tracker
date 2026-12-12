import type { IWalletQueries } from "@/modules/wallets/application/interfaces/wallet-queries.interface"
import type { ICardQueries } from "@/modules/cards/application/interfaces/card-queries.interface"
import type { WalletSummary } from "@/modules/wallets/models/wallet.schema"
import type { CardSummary } from "@/modules/cards/models/card.schema"
import type { ICustodyOptionsProvider } from "../interfaces/operation-options-provider.interface"
import type { CustodyOption } from "../../models/operation-options.schema"

function fromWallet({ id, name, icon, color, amount }: WalletSummary): CustodyOption {
  return { id, name, icon, color, type: "WALLET", subtitle: "Carteira", balanceCents: amount }
}

function fromCard({ id, name, icon, color, availableLimit }: CardSummary): CustodyOption {
  return {
    id,
    name,
    icon,
    color,
    type: "CREDIT",
    subtitle: "Cartão de crédito",
    balanceCents: availableLimit,
  }
}

/**
 * Meios de pagamento: carteiras e cartões ativos em uma lista só, por nome (DIR-ARQ-015).
 * Saldo e limite chegam prontos dos módulos donos; aqui não há consulta nem cálculo.
 */
export class CustodyOptionsService implements ICustodyOptionsProvider {
  constructor(
    private readonly walletQueries: Pick<IWalletQueries, "listActiveWallets">,
    private readonly cardQueries: Pick<ICardQueries, "listActiveCards">
  ) {}

  async listCustodyOptions(spaceId?: number): Promise<CustodyOption[]> {
    if (!spaceId || spaceId <= 0) return []

    const [wallets, cards] = await Promise.all([
      this.walletQueries.listActiveWallets(spaceId),
      this.cardQueries.listActiveCards(spaceId),
    ])

    return [...wallets.map(fromWallet), ...cards.map(fromCard)].sort((a, b) =>
      a.name.localeCompare(b.name, "pt-BR")
    )
  }
}
