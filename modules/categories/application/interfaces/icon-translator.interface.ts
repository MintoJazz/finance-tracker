/**
 * Traduz um termo de busca de ícone (pt-BR) para termos em inglês.
 * Lança exceção em falha de rede/timeout; quem chama decide o fallback.
 */
export interface IIconTranslator {
  translate(term: string): Promise<string[]>;
}
