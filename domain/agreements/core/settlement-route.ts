import type { SettlementLink } from "../models/agreement-account.schema";

/** Onde a baixa de uma conta termina: na carteira, num cartão do espaço ou em outro espaço. */
export type SettlementRoute =
    /** `walletId` é a carteira sugerida; `null` quando nenhuma foi escolhida. */
    | { kind: "WALLET"; walletId: number | null }
    | { kind: "CARD"; cardId: number }
    | { kind: "OTHER_SPACE"; contextId: number; mode: SettlementLink["mode"] };

const WALLET: SettlementRoute = { kind: "WALLET", walletId: null };

/**
 * Segue os vínculos de baixa a partir da conta (DIR-DB-050). O que decide é o tipo da outra conta e o
 * espaço dela: em outro espaço, o caminho para; no mesmo, o cartão encerra e a conta a pagar ou a
 * receber leva ao próximo vínculo. Sem vínculo, a baixa é pela carteira.
 */
export function resolveSettlementRoute(balanceId: number, contextId: number, links: SettlementLink[]): SettlementRoute {
    const visited = new Set<number>();
    let current = balanceId;

    while (!visited.has(current)) {
        visited.add(current);
        const own = links.filter((link) => link.balanceId === current);
        // O destino da própria conta vem antes de quem baixa nela.
        const link = own.find(({ direction }) => direction === "OUT") ?? own.find(({ other }) => other.contextId !== contextId);
        if (!link) return WALLET;

        const { other, mode } = link;
        if (other.contextId !== contextId) return { kind: "OTHER_SPACE", contextId: other.contextId, mode };
        if (other.type === "CREDIT") return { kind: "CARD", cardId: other.balanceId };
        if (other.type === "WALLET") return { kind: "WALLET", walletId: other.balanceId };
        if (other.type !== "PAYABLE" && other.type !== "RECEIVABLE") return WALLET;
        current = other.balanceId;
    }

    return WALLET;
}
