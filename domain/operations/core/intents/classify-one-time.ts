import { z } from "zod";
import { isClassificationEmpty } from "@/domain/categories/models/category-classification.schema";
import type { IntentRule } from "./intent.types";

const ClassifyOneTimeSliceSchema = z.object({});

/**
 * Escolher já a categoria do acordo pontual. Ligada, a classificação volta a ser pedida, inteira; quem já
 * tinha escolhido uma antes de virar pontual não a perde.
 */
export const classifyOneTimeRule: IntentRule<"CLASSIFY_ONE_TIME", z.infer<typeof ClassifyOneTimeSliceSchema>> = {
    key: "CLASSIFY_ONE_TIME",
    slice: ClassifyOneTimeSliceSchema,
    initialSlice: () => ({}),
    requires: ["CREATE_ONE_TIME"],
    restores: ["classification"],
    changes: ["classification"],
    startsWith: (draft) => !isClassificationEmpty(draft),
};
