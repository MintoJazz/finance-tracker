export interface RouteDefinition<TKey extends string = string> {
  pattern: string
  /** Texto fixo do item; vazio mostra o esqueleto até `useBreadcrumbLabel` informar o nome. */
  label: string
  parent?: TKey
}

/** Rotas do cabeçalho, declaradas por quem é dono delas (hoje `app/`). Só dados serializáveis. */
export type RouteMap = Record<string, RouteDefinition>

export interface Crumb {
  key: string
  label: string
  href: string
  isCurrent: boolean
}
