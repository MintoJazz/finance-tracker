"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const DEFAULT_FALLBACK_DELAY_MS = 300;

export interface UseRouteModalOptions {
  /** Tempo (ms) de fallback para chamar `router.back()` caso a animação não dispare `onOpenChangeComplete`. */
  fallbackDelayMs?: number;
  /** Endereço para onde fechar. Sem ele, volta para a tela anterior do histórico. */
  closeTo?: string;
}

export interface UseRouteModalReturn {
  isOpen: boolean;
  onClose: () => void;
  onOpenChange: (open: boolean) => void;
  onOpenChangeComplete: (open: boolean) => void;
}

/**
 * Coordena o ciclo de vida de fechamento de modais/sheets em rotas interceptadas:
 * dispara a animação de saída, chama `router.back()` via `onOpenChangeComplete`
 * e mantém um `setTimeout` de fallback com limpeza automática no unmount.
 */
export function useRouteModal(
  options?: UseRouteModalOptions,
): UseRouteModalReturn {
  const fallbackDelayMs = options?.fallbackDelayMs ?? DEFAULT_FALLBACK_DELAY_MS;
  const closeTo = options?.closeTo;
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(true);
  const hasNavigatedRef = useRef(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearFallbackTimeout = useCallback(() => {
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const navigateBack = useCallback(() => {
    clearFallbackTimeout();
    if (!hasNavigatedRef.current) {
      hasNavigatedRef.current = true;
      if (closeTo) router.replace(closeTo, { scroll: false });
      else router.back();
    }
  }, [clearFallbackTimeout, closeTo, router]);

  const onClose = useCallback(() => {
    setIsOpen(false);
    clearFallbackTimeout();
    timeoutRef.current = setTimeout(navigateBack, fallbackDelayMs);
  }, [clearFallbackTimeout, fallbackDelayMs, navigateBack]);

  const onOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        onClose();
      }
    },
    [onClose],
  );

  const onOpenChangeComplete = useCallback(
    (open: boolean) => {
      if (!open) {
        navigateBack();
      }
    },
    [navigateBack],
  );

  useEffect(() => {
    return () => {
      clearFallbackTimeout();
    };
  }, [clearFallbackTimeout]);

  return {
    isOpen,
    onClose,
    onOpenChange,
    onOpenChangeComplete,
  };
}
