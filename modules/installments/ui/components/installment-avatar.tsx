import { EntityAvatar, type EntityAvatarProps } from "@/components/entity-avatar";
import {
    isInstallmentPaid,
    type InstallmentSummary,
} from "@/modules/installments/models/schemas/installment-item.schema";

export interface InstallmentAvatarProps extends Pick<EntityAvatarProps, "size" | "className"> {
    item: Pick<
        InstallmentSummary,
        "name" | "icon" | "color" | "paidInstallments" | "totalInstallments"
    >;
}

/** Imagem do parcelamento (a da categoria), apagada quando quitado. */
export function InstallmentAvatar({ item, size, className }: InstallmentAvatarProps) {
    return (
        <EntityAvatar
            name={item.name}
            icon={item.icon}
            color={item.color}
            size={size}
            dimmed={isInstallmentPaid(item)}
            className={className}
        />
    );
}
