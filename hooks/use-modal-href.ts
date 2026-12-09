"use client";

import { useCallback } from "react";
import { useSearchParams } from "next/navigation";

/**
 * Monta o href de um modal em rota interceptada preservando a query atual da URL.
 *
 * A tela de fundo continua montada e lê os parâmetros da URL; preservá-los evita
 * re-buscas inesperadas na tela de fundo durante a navegação para o modal.
 */
export function useModalHref(): (path: string) => string {
  const searchParams = useSearchParams();
  const query = searchParams.toString();

  return useCallback(
    (path: string) => (query ? `${path}?${query}` : path),
    [query],
  );
}
