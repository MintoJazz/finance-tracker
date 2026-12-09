import { RECURRENCE_LIST_ACTIONS } from "./list";
import type { RecurrenceItemAction } from "./types";

export const RECURRENCE_PROFILE_ACTIONS: RecurrenceItemAction[] =
    RECURRENCE_LIST_ACTIONS.filter((action) => action.id !== "view");
