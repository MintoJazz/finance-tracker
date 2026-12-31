import { cardHref, installmentHref, recurrenceHref, walletHref } from "@/lib/routes";
import type { AccountLink, AccountType } from "@/types/account-link.types";

/** Página de cada tipo de conta; `null` enquanto não existir. Reserva não é carteira (DIR-DOM-012). */
const LINK_ROUTES: Readonly<Record<AccountType, ((link: AccountLink) => string) | null>> = {
    CATEGORY: null,
    WALLET: ({ target }) => walletHref(target.id),
    RESERVE: null,
    CREDIT: ({ target, period }) => cardHref(target.id, period),
    PAYABLE: ({ target }) => recurrenceHref(target.id),
    RECEIVABLE: ({ target }) => recurrenceHref(target.id),
    INSTALLMENT: ({ target }) => installmentHref(target.id),
};

export function resolveLinkHref(link: AccountLink): string | null {
    if (link.isOneTime) return null;
    return LINK_ROUTES[link.type]?.(link) ?? null;
}

/** Vira cartão em "Vínculos": o que tem página e a categoria, que fica sem destino até a tela nova. */
export function isLinkCard(link: AccountLink): boolean {
    return link.type === "CATEGORY" || resolveLinkHref(link) !== null;
}

/** Vínculo em uma linha de texto: "Fatura: Nubank". */
export function resolveLinkText(link: AccountLink): string {
    return `${link.label}: ${link.target.name}`;
}
