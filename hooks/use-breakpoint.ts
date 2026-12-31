"use client";

import { useEffect, useSyncExternalStore } from "react";

export function useMediaQuery(query: string): boolean {
    const subscribe = (callback: () => void) => {
        if (typeof window === "undefined") {
            return () => {};
        }

        const media = window.matchMedia(query);
        media.addEventListener("change", callback);
        return () => media.removeEventListener("change", callback);
    };

    const getSnapshot = () => {
        if (typeof window === "undefined") {
            return false;
        }
        return window.matchMedia(query).matches;
    };

    const getServerSnapshot = () => false;

    return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useIsDesktop(breakpoint = "(min-width: 768px)"): boolean {
    const isDesktop = useMediaQuery(breakpoint);

    useEffect(() => {
        const viewport = isDesktop ? "desktop" : "mobile";
        document.cookie = `viewport=${viewport}; path=/; max-age=31536000; SameSite=Lax`;
    }, [isDesktop]);

    return isDesktop;
}

/** Onde o layout muda, em px. No Tailwind: `md` e `min-[76rem]`. */
const COMPACT_MIN_WIDTH = 768;
/** Acima do iPad de 11" deitado (1210px): cabem lado a lado o conteúdo inteiro (816px) e o menu (256px) ou o drawer (380px). */
const MEDIUM_MIN_WIDTH = 1216;
/** Cabem lado a lado o menu, o conteúdo inteiro e o drawer (380px). */
const WIDE_MIN_WIDTH = 1452;

/**
 * - `mobile`: telas do celular;
 * - `compact`: telas do desktop com menu e drawer flutuando por cima, como no iPad;
 * - `medium`: menu ao lado do conteúdo, até um drawer abrir e tomar o lugar dele;
 * - `wide`: menu, conteúdo e drawer lado a lado.
 */
export type Breakpoint = "mobile" | "compact" | "medium" | "wide";

const matchesMin = (width: number) => window.matchMedia(`(min-width: ${width}px)`);

const subscribeBreakpoint = (onChange: () => void) => {
    const queries = [COMPACT_MIN_WIDTH, MEDIUM_MIN_WIDTH, WIDE_MIN_WIDTH].map(matchesMin);
    queries.forEach((query) => query.addEventListener("change", onChange));
    return () => queries.forEach((query) => query.removeEventListener("change", onChange));
};

const getBreakpoint = (): Breakpoint => {
    if (matchesMin(WIDE_MIN_WIDTH).matches) return "wide";
    if (matchesMin(MEDIUM_MIN_WIDTH).matches) return "medium";
    return matchesMin(COMPACT_MIN_WIDTH).matches ? "compact" : "mobile";
};

const getServerBreakpoint = (): Breakpoint => "wide";

/**
 * Faixa de largura da janela, para o comportamento do layout. Só muda de valor ao trocar de faixa.
 * No servidor vale `wide`: o que não pode piscar na carga também precisa da classe do Tailwind.
 * Para escolher entre a tela do celular e a do desktop, use `ViewContainer` (DIR-FE-018).
 */
export function useBreakpoint(): Breakpoint {
    return useSyncExternalStore(subscribeBreakpoint, getBreakpoint, getServerBreakpoint);
}

export function useIsMobile(): boolean {
    return useBreakpoint() === "mobile";
}
