"use client";

import { useId, useMemo, useState } from "react";
import type { ActionFormBinding } from "./types";

/** Estado de envio e validade do formulário, para o botão de envio da casca (`DIR-FE-012`). */
export function useActionFormBinding() {
    const formId = useId();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isValid, setIsValid] = useState(true);

    const binding = useMemo<ActionFormBinding>(
        () => ({ formId, onSubmittingChange: setIsSubmitting, onValidityChange: setIsValid }),
        [formId],
    );

    return { binding, isSubmitting, isValid };
}
