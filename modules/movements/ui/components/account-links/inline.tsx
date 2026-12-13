import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AccountLink } from "@/modules/movements/models/account-link.schema";
import { resolveLinkHref, resolveLinkText } from "../../themes/account-link";

interface AccountLinksInlineProps {
    links: AccountLink[];
    className?: string;
}

/**
 * Contas ligadas em uma linha de texto (tabelas): a principal, clicável se tiver página,
 * e, havendo mais, quantas faltam (nomes no `title`).
 */
export function AccountLinksInline({ links, className }: AccountLinksInlineProps) {
    const [main, ...others] = links;
    if (!main) return null;

    const isCategory = main.type === "CATEGORY";
    const text = isCategory ? main.target.name : resolveLinkText(main);
    const title = links.map(resolveLinkText).join("\n");
    const href = resolveLinkHref(main);

    return (
        <span
            className={cn(
                "flex items-center gap-1 text-xs text-muted-foreground font-normal min-w-0 max-w-full",
                className
            )}
            title={title}
        >
            {href ? (
                <Link
                    href={href}
                    onClick={(e) => e.stopPropagation()}
                    className={cn(
                        "inline-flex items-center gap-1 min-w-0 hover:underline group",
                        // Categoria está em quase toda linha: só se destaca ao passar o mouse
                        isCategory ? "hover:text-foreground" : "text-primary font-medium"
                    )}
                >
                    <span className="truncate">{text}</span>
                    {!isCategory && (
                        <ArrowUpRight className="size-3 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0" />
                    )}
                </Link>
            ) : (
                <span className="truncate">{text}</span>
            )}
            {others.length > 0 && <span className="shrink-0">+{others.length}</span>}
        </span>
    );
}
