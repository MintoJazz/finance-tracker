/** Confirma que a conta do extrato existe no contexto; arquivada também conta (DIR-ARQ-010). */
export interface IWalletLookupProvider {
    findWalletById(
        id: number,
        contextId: number
    ): Promise<{ id: number; name: string } | null>;
}

export interface ICardLookupProvider {
    findCardById(
        id: number,
        contextId: number
    ): Promise<{ id: number; name: string } | null>;
}
