import * as React from "react";
import { EntityAvatar } from "@/components/entity-avatar";
import { EntityDrawer } from "@/components/entity-drawer";
import type { AccountLink } from "@/types/account-link.types";
import { isLinkCard, resolveLinkHref } from "../../themes/account-link";

interface AccountLinksProps {
    links: AccountLink[];
}

/** Bloco "Vínculos" da gaveta: as contas com página e a categoria (DIR-UX-013). */
export function AccountLinks({ links }: AccountLinksProps) {
    return (
        <EntityDrawer.Links>
            {links.filter(isLinkCard).map((link) => (
                <EntityDrawer.Link
                    key={`${link.type}-${link.target.id}`}
                    media={<EntityAvatar {...link.target} />}
                    label={link.label}
                    name={link.target.name}
                    href={resolveLinkHref(link) ?? undefined}
                />
            ))}
        </EntityDrawer.Links>
    );
}

/** As contas ligadas sem página própria: ficam nos detalhes, como texto. */
export function AccountLinkDetails({ links }: AccountLinksProps) {
    return links
        .filter((link) => !isLinkCard(link))
        .map((link) => (
            <EntityDrawer.Detail key={`${link.type}-${link.target.id}`} label={link.label}>
                {link.target.name}
            </EntityDrawer.Detail>
        ));
}
