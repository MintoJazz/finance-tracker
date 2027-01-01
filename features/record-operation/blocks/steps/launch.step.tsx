import { defineStep } from "@/components/wizard";
import type { PartialOperationDraft } from "@/domain/operations/models/operation-draft.schema";
import { descriptionField, descriptionSchema } from "./description-date.step";

/** Computador, primeira etapa: o que é. */
export const launchSteps = () => [
    {
        ...defineStep<typeof descriptionSchema, PartialOperationDraft>({
            id: "launch",
            title: "Lançamento",
            schema: descriptionSchema,
            fields: [descriptionField({ label: "Descrição do lançamento" })],
        }),
        summary: ({ base }: Partial<PartialOperationDraft>) => base?.description?.trim() ?? "",
    },
];
