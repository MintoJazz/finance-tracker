import { RECURRENCE_LIST_ACTIONS } from "@/features/recurrences-overview/commands/list";
import type { RecurrenceItemAction } from "@/features/recurrences-overview/commands/types";

export const RECURRENCE_PROFILE_ACTIONS: RecurrenceItemAction[] =
    RECURRENCE_LIST_ACTIONS.filter((action) => action.id !== "view");
