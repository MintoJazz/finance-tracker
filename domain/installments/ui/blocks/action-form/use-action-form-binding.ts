"use client";

import { useId, useMemo, useState } from "react";
import type { ActionFormBinding } from "./types";

/** Estado de envio, validade e alteração do formulário, para a casca que o envolve (`DIR-FE-012`). */
export function useActionFormBinding() {
    const formId = useId();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isValid, setIsValid] = useState(true);
    const [isDirty, setIsDirty] = useState(false);

    const binding = useMemo<ActionFormBinding>(
        () => ({ formId, onSubmittingChange: setIsSubmitting, onValidityChange: setIsValid, onDirtyChange: setIsDirty }),
        [formId],
    );

    return { binding, isSubmitting, isValid, isDirty };
}
