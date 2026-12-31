/**
 * Endereços das páginas de entidade (DIR-FE-024). Só caminhos: quem se liga a quem é decidido
 * por cada tela. Não importa nada, para poder ser usado por qualquer módulo sem ciclo.
 */

export const WALLETS_HREF = "/wallets"

export const walletHref = (id: number) => `/wallets/${id}`

/** Painel da carteira ao lado da lista (desktop). Aberto direto, leva à página dela. */
export const walletPanelHref = (id: number) => `/wallets/${id}/panel`

/** Com `period`, abre na fatura daquele ciclo; sem ele, na fatura atual. */
export const cardHref = (id: number, period?: { from: string; to: string } | null) =>
  period ? `/cards/${id}?from=${period.from}&to=${period.to}` : `/cards/${id}`

export const recurrenceHref = (id: number) => `/recurrences/${id}`

export const installmentHref = (id: number) => `/installments/${id}`
