import * as React from "react";
import { EntityAvatar } from "@/components/entity-avatar";
import { EntityDrawer } from "@/components/entity-drawer";
import type { AccountLink } from "@/modules/movements/models/account-link.schema";
import { resolveLinkHref } from "../../themes/account-link";

interface AccountLinksProps {
    links: AccountLink[];
}

/** Bloco "Vínculos" da gaveta: as contas ligadas que têm página (DIR-UX-013). */
export function AccountLinks({ links }: AccountLinksProps) {
    return (
        <EntityDrawer.Links>
            {links.map((link) => {
                const href = resolveLinkHref(link);
                return (
                    href && (
                        <EntityDrawer.Link
                            key={`${link.type}-${link.target.id}`}
                            media={<EntityAvatar {...link.target} />}
                            label={link.label}
                            name={link.target.name}
                            href={href}
                        />
                    )
                );
            })}
        </EntityDrawer.Links>
    );
}

/** As contas ligadas sem página própria: ficam nos detalhes, como texto. */
export function AccountLinkDetails({ links }: AccountLinksProps) {
    return links
        .filter((link) => resolveLinkHref(link) === null)
        .map((link) => (
            <EntityDrawer.Detail key={`${link.type}-${link.target.id}`} label={link.label}>
                {link.target.name}
            </EntityDrawer.Detail>
        ));
}
