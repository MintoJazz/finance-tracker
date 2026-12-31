import type { ReactNode } from "react";

/** O que o formulário recebe para ligar o botão de envio da casca (que fica fora do `<form>`). */
export interface ActionFormBinding {
    formId: string;
    onSubmittingChange: (isSubmitting: boolean) => void;
    onValidityChange: (isValid: boolean) => void;
    /** Há algo alterado e não salvo; no desktop, trocar de drawer pergunta antes. */
    onDirtyChange: (isDirty: boolean) => void;
}

export interface InstallmentActionFormProps {
    isOpen: boolean;
    title: string;
    description: string;
    submitText?: string;
    onClose: () => void;
    onOpenChangeComplete?: (open: boolean) => void;
    children: (form: ActionFormBinding) => ReactNode;
}
