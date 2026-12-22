import type { RouteDefinition } from "./types"

/**
 * Só checa em tempo de compilação que `parent` aponta para uma chave existente.
 * Fica fora do `index.tsx` (`"use client"`) para poder ser chamado em módulo de servidor.
 */
export function defineRoutes<const T extends Record<string, RouteDefinition<Extract<keyof T, string>>>>(r: T) {
  return r
}
