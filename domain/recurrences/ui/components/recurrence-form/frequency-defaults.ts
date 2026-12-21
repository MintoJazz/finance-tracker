import type { UseFormSetValue } from "react-hook-form";
import type {
    RecurrenceBaseValues,
    RecurrenceFormFrequency,
} from "@/domain/recurrences/models/recurrence-form.schema";

/** Ajusta os prazos ao trocar de frequência (semanal usa 0–6, mensal usa 1–31). */
export function applyFrequencyDefaults(
    next: RecurrenceFormFrequency,
    prev: RecurrenceFormFrequency | undefined,
    setValue: UseFormSetValue<RecurrenceBaseValues>
) {
    if (next === prev) return;
    if (next === "WEEKLY") {
        setValue("dueDay", 1);
        setValue("closingDay", 1);
        return;
    }
    if (prev === "WEEKLY") {
        setValue("dueDay", 10);
        setValue("closingDay", 5);
    }
    if (next === "YEARLY") {
        const month = new Date().getMonth() + 1;
        setValue("dueMonth", month);
        setValue("closingMonth", month);
    }
}
