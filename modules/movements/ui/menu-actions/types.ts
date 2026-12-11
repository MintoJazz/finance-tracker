import type { Action } from "@/types/actions.types";
import type { MovementListItem } from "@/modules/movements/models/movement-list-item.schema";

export interface StatementItemActionContext {
    onViewDetails?: (item: MovementListItem) => void;
    onReverse?: (item: MovementListItem) => void;
}

export type StatementItemContext = {
    item: MovementListItem;
} & StatementItemActionContext;

export type StatementItemAction = Action<StatementItemContext>;
