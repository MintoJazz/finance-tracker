"use client"

import * as React from "react"
import { CheckIcon, PencilIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useWizard, type WizardStep } from "../core"
import { WizardNext, WizardStepContent } from "../components"

export interface WizardStepsProps {
  /** O que vale para todos os passos e fica sempre à vista, acima deles. */
  children?: React.ReactNode
  /** Texto do botão no último passo. */
  submitText: string
  onCancel: () => void
}

/**
 * Passos que se abrem um embaixo do outro, num drawer lateral: o feito vira uma linha com o resumo
 * (`summary`) e volta a abrir ao ser tocado; os próximos já aparecem pelo nome. Com um passo só, ficam apenas os campos.
 */
export function WizardSteps({ children, submitText, onCancel }: WizardStepsProps) {
  const { steps, index, data, isLast, isSubmitting, goTo } = useWizard()
  const hasRows = steps.length > 1

  const rows = (from: number, to?: number) =>
    steps.slice(from, to).map((step, offset) => <StepRow key={step.id} step={step} position={from + offset} current={index} data={data} onOpen={() => goTo(step.id)} />)

  return (
    <div className="flex min-w-0 flex-col gap-2">
      {children}
      {hasRows && rows(0, index + 1)}
      <WizardStepContent focusFirstField className="overflow-x-visible" />
      {hasRows && rows(index + 1)}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancelar
        </Button>
        <WizardNext>{isLast ? submitText : "Continuar"}</WizardNext>
      </div>
    </div>
  )
}

interface StepRowProps {
  step: WizardStep<unknown>
  position: number
  current: number
  data: Partial<unknown>
  onOpen: () => void
}

function StepRow({ step, position, current, data, onOpen }: StepRowProps) {
  const isDone = position < current
  const isCurrent = position === current

  return (
    <button
      type="button"
      disabled={!isDone}
      aria-current={isCurrent ? "step" : undefined}
      onClick={onOpen}
      className={cn(
        "-mx-2 flex h-8 min-w-0 items-center gap-2 rounded-lg px-2 text-left text-sm outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
        isDone && "cursor-pointer hover:bg-muted"
      )}
    >
      <span
        className={cn(
          "flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums",
          isDone && "bg-primary/12 text-primary",
          isCurrent && "bg-primary text-primary-foreground",
          position > current && "border border-border text-muted-foreground"
        )}
      >
        {isDone ? <CheckIcon className="size-3" /> : position + 1}
      </span>
      <span className={cn("shrink-0 font-medium", position > current && "text-muted-foreground")}>{step.title}</span>
      {isDone && (
        <>
          <span className="min-w-0 flex-1 truncate text-right text-muted-foreground">{step.summary?.(data)}</span>
          <PencilIcon className="size-4 shrink-0 text-muted-foreground" />
        </>
      )}
    </button>
  )
}
