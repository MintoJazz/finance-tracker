import { ReviewStep, type WizardStep } from "@/components/wizard"
import type { SignupInput } from "@/features/signup/schemas/signup.schema"

export const reviewStep: WizardStep<SignupInput> = {
  id: "review",
  title: "Revisão",
  description: "Confira seus dados antes de concluir o cadastro",
  submitText: "Criar Conta",
  component: ReviewStep,
}
