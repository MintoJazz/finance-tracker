import type { InstallmentFormValues } from "@/features/create-installment/schemas/create-installment.schema";
import type { InstallmentFormOptions } from "@/features/create-installment/schemas/form-options.schema";

export interface InstallmentWizardProps {
  /** Categorias, subcategorias e cartões */
  options: InstallmentFormOptions;
  /** Valores iniciais para o formulário */
  initialData?: Partial<InstallmentFormValues>;
  /** Executado ao concluir todas as etapas com dados validados */
  onSubmit: (data: InstallmentFormValues) => void | Promise<void>;
  /** Executado ao fechar ou cancelar o wizard */
  onClose?: () => void;
  /** Texto do botão de submissão na etapa final */
  submitText?: string;
  className?: string;
}
