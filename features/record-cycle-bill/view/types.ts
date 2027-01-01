import type { WizardStep } from "@/components/wizard";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import type { UseRouteFormModalReturn } from "@/hooks/use-route-form-modal";
import type { CycleBillFormValues } from "../schemas/record-cycle-bill.schema";
import type { CycleBillPreview } from "../use-cases/get-cycle-bill.use-case";

export interface CycleBillModalInput {
    cycle: CycleRef;
    bill: CycleBillPreview;
    options: CategoryOptions;
}

export interface CycleBillModalProps extends UseRouteFormModalReturn<CycleBillFormValues> {
    title: string;
    description: string;
    steps: WizardStep<CycleBillFormValues>[];
    initialData: CycleBillFormValues;
}
