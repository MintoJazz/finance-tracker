import { EntityAvatar } from "@/components/entity-avatar";
import { EntityDrawer } from "@/components/entity-drawer";
import type { RecurrenceSummary } from "@/domain/recurrences/models/recurrence.schema";
import { cardHref, walletHref } from "@/lib/routes";

/** Vínculo do painel e da gaveta com a carteira ou o cartão sugerido; sem meio, não aparece. */
export function RecurrencePaymentMethodLink({ paymentMethod }: Pick<RecurrenceSummary, "paymentMethod">) {
    if (!paymentMethod) return null;
    const { id, name, icon, color, kind } = paymentMethod;
    return (
        <EntityDrawer.Link
            media={<EntityAvatar name={name} icon={icon} color={color} />}
            label={kind === "CREDIT" ? "Cartão" : "Carteira"}
            name={name}
            href={kind === "CREDIT" ? cardHref(id) : walletHref(id)}
        />
    );
}
