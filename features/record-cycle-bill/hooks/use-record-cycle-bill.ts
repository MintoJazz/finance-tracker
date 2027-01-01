"use client";

import { useCallback, useMemo } from "react";
import { translateIconSearchAction } from "@/features/icon-search/actions/translate-icon-search.action";
import { useRouteFormModal } from "@/hooks/use-route-form-modal";
import { recordCycleBillAction } from "../actions/record-cycle-bill.action";
import { BILL_TITLES, buildBillDesktopSteps, buildBillMobileSteps, describeBill } from "../blocks/steps";
import type { CycleBillFormValues } from "../schemas/record-cycle-bill.schema";
import type { CycleBillModalInput, CycleBillModalProps } from "../view/types";

function useRecordCycleBill({ cycle, bill }: CycleBillModalInput) {
    const { name, direction, expected, needsCategory } = bill;
    const persist = useCallback((values: CycleBillFormValues) => recordCycleBillAction({ ...values, cycle }), [cycle]);
    const modal = useRouteFormModal<CycleBillFormValues>({
        persist,
        messages: {
            successTitle: direction === "DEBIT" ? "Conta a pagar registrada" : "Conta a receber registrada",
            successDescription: `"${name}" agora aparece em atraso e conta nos totais.`,
            errorTitle: "Erro ao registrar a conta",
        },
    });

    const initialData = useMemo<CycleBillFormValues>(
        () => ({ amount: expected, hasCategory: needsCategory, categoryId: null, subcategoryId: null, newCategory: null, newSubcategory: null }),
        [expected, needsCategory],
    );
    return { ...modal, title: BILL_TITLES[direction], description: describeBill(bill), initialData };
}

export function useRecordCycleBillDesktop(input: CycleBillModalInput): CycleBillModalProps {
    const modal = useRecordCycleBill(input);
    const steps = useMemo(() => buildBillDesktopSteps(input.bill, input.options, translateIconSearchAction), [input.bill, input.options]);
    return { ...modal, steps };
}

export function useRecordCycleBillMobile(input: CycleBillModalInput): CycleBillModalProps {
    const modal = useRecordCycleBill(input);
    const steps = useMemo(() => buildBillMobileSteps(input.bill, input.options, translateIconSearchAction), [input.bill, input.options]);
    return { ...modal, steps };
}
