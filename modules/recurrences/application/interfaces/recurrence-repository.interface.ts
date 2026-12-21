import type { NewRecurrence } from "@/domain/recurrences/models/recurrence-form.schema";
import type { RecurrenceEntity, RecurrenceRef } from "@/domain/recurrences/models/recurrence.schema";

export type CreateRecurrenceRepositoryDTO = NewRecurrence;
export type RecurrenceStatusRecord = RecurrenceEntity;

export interface IRecurrenceRepository {
    create(data: NewRecurrence): Promise<RecurrenceRef>;
    findByIdAndContextId(id: number, contextId: number): Promise<RecurrenceEntity | null>;
    update(id: number, contextId: number, data: { name: string; subcategoryId: number }): Promise<RecurrenceRef>;
    archive(id: number, contextId: number): Promise<RecurrenceRef>;
    restore(id: number, contextId: number): Promise<RecurrenceRef>;
    setActive(id: number, contextId: number, isActive: boolean): Promise<RecurrenceRef & { isActive: boolean }>;
}
