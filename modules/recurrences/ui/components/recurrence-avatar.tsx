import { EntityAvatar, type EntityAvatarProps } from "@/components/entity-avatar";
import type { RecurrenceSummary } from "@/modules/recurrences/models/schemas/recurrence-item.schema";

export interface RecurrenceAvatarProps extends Pick<EntityAvatarProps, "size" | "className"> {
    item: Pick<RecurrenceSummary, "name" | "icon" | "color" | "isActive">;
}

/** Imagem da recorrência (a própria ou a da categoria), apagada quando inativa. */
export function RecurrenceAvatar({ item, size, className }: RecurrenceAvatarProps) {
    return (
        <EntityAvatar
            name={item.name}
            icon={item.icon}
            color={item.color}
            size={size}
            dimmed={!item.isActive}
            className={className}
        />
    );
}
