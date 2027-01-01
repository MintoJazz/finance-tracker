"use client"

import { Sparkles } from "lucide-react"
import type { FieldValues, Path } from "react-hook-form"
import { OptionPills, type PillOption } from "@/components/option-pills"
import type { FormFieldItem } from "@/types/form.types"
import { useWizard } from "../core"

/** Uma pílula que liga e desliga um campo booleano do formulário (`key`), e com ele campos ou etapas. */
export interface WizardOption extends Omit<PillOption, "active"> {
  /** As telas em que aparece; sem isto, todas. */
  at?: readonly string[]
  /** Só aparece quando faz sentido para o que já foi preenchido. */
  when?: (data: Record<string, unknown>) => boolean
  /** Para onde voltar ao desligar a opção que trouxe a tela atual; sem isto, segue para a próxima. */
  returnTo?: string
}

/** As opções adicionais do formulário, acima dos botões ou como uma linha de campos. */
export function WizardOptions({ options }: { options: readonly WizardOption[] }) {
  const { data, step, goTo, update } = useWizard<Record<string, unknown>>()
  const visible = options.filter(({ at, when }) => (at?.includes(step.id) ?? true) && (when?.(data) ?? true))

  const toggle = (key: string) => {
    const patch = { [key]: !data[key] }
    const { returnTo } = visible.find((option) => option.key === key) ?? {}
    const remains = step.when?.({ ...data, ...patch }) ?? true
    // Antes do `update`: `goTo` grava o que está na tela por cima dos dados.
    if (returnTo && data[key] && !remains) goTo(returnTo)
    update(patch)
  }

  return (
    <OptionPills
      options={visible.map(({ key, label, description, icon }) => ({ key, label, description, icon, active: Boolean(data[key]) }))}
      onSelect={toggle}
      label="Opções:"
      labelIcon={Sparkles}
      ariaLabel="Opções adicionais do formulário"
    />
  )
}

/** As mesmas opções como uma linha do formulário, para a tela que reúne os campos. Some quando nenhuma cabe. */
export const wizardOptionsField = <T extends FieldValues>(options: readonly WizardOption[]): FormFieldItem<T> => ({
  name: (options.at(-1)?.key ?? "") as Path<T>,
  hidden: (values) => !options.some(({ when }) => when?.(values) ?? true),
  children: () => <WizardOptions options={options} />,
})
