/**
 * Cálculo de vigência do contrato do cartão. É de `agreements`, ainda legado: quem liga é a
 * factory (DIR-ARQ-024).
 */
export interface AgreementLedger {
    sumEffectiveAmount(entries: { amount: number; effectiveAt: Date }[], at?: Date): number;
    hasEntriesAfter(entries: { amount: number; effectiveAt: Date }[], at: Date): boolean;
    resolveEffectiveRule<T extends { effectiveFrom: Date }>(rules: T[], today?: Date): T | undefined;
}
