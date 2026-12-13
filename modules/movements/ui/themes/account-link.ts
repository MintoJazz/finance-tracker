import { cardHref, categoryHref, installmentHref, recurrenceHref, walletHref } from "@/lib/routes";
import type { AccountLink, AccountType } from "@/modules/movements/models/account-link.schema";

/** Página de cada tipo de conta; `null` enquanto não existir. Reserva não é carteira (DIR-DOM-012). */
const LINK_ROUTES: Readonly<Record<AccountType, ((link: AccountLink) => string) | null>> = {
    CATEGORY: ({ target }) => categoryHref(target.id),
    WALLET: ({ target }) => walletHref(target.id),
    RESERVE: null,
    CREDIT: ({ target, period }) => cardHref(target.id, period),
    PAYABLE: ({ target }) => recurrenceHref(target.id),
    RECEIVABLE: ({ target }) => recurrenceHref(target.id),
    INSTALLMENT: ({ target }) => installmentHref(target.id),
};

export function resolveLinkHref(link: AccountLink): string | null {
    return LINK_ROUTES[link.type]?.(link) ?? null;
}

/** Vínculo em uma linha de texto: "Fatura: Nubank". */
export function resolveLinkText(link: AccountLink): string {
    return `${link.label}: ${link.target.name}`;
}
