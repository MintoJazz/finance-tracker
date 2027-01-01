"use client";

import { useState } from "react";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import { success, type Result } from "@/types/result.types";
import type { CycleBillPreview } from "../use-cases/get-cycle-bill.use-case";
import type { CycleBillModalInput } from "../view/types";

/** O que a rota leu. */
export interface LoadedCycleBill {
    cycle: CycleRef;
    bill: Result<CycleBillPreview>;
    options: Result<CategoryOptions>;
}

function toInput({ cycle, bill, options }: LoadedCycleBill): Result<CycleBillModalInput> {
    if (!bill.success) return bill;
    if (!options.success) return options;
    const { categories, subcategories } = options.data;
    return success({ cycle, bill: bill.data, options: { categories, subcategories } });
}

/** Vale o que abriu o modal: gravar relê a rota, e a conta recém-registrada viraria um erro com o modal ainda fechando. */
export function useOpenedCycleBill(loaded: LoadedCycleBill): Result<CycleBillModalInput> {
    const [opened] = useState(() => toInput(loaded));
    return opened;
}
