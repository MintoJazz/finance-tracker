"use client"

import * as React from "react"
import { SideDrawer } from "@/components/side-drawer"
import { Button } from "@/components/ui/button"
import { Wizard, useWizard, type WizardProps } from "../core"
import { WizardNext, WizardProgress, WizardStepContent } from "../components"

export interface WizardSideDrawerProps<TData>
  extends Pick<WizardProps<TData>, "steps" | "initialData" | "pruneInactive"> {
  isOpen: boolean
  onClose: () => void
  onOpenChangeComplete?: (open: boolean) => void
  title: string
  description?: string
  /** Texto do botão no último passo. */
  submitText: string
  onSubmit: (data: TData) => void | Promise<void>
  /** Ação à parte (ex.: remover), à esquerda do rodapé, longe do botão principal. */
  secondaryAction?: React.ReactNode
  /** Outro arranjo dos passos, no lugar do comum (ex.: `WizardSteps`). */
  children?: React.ReactNode
}

/** Com um passo só, o título do drawer basta; os passos extras mostram progresso e nome. */
function WizardSideDrawerLayout({ onClose, submitText, secondaryAction }: Pick<WizardSideDrawerProps<unknown>, "onClose" | "submitText" | "secondaryAction">) {
  const { step, steps, isFirst, isLast, isSubmitting, back } = useWizard()

  return (
    <div className="flex flex-col gap-4">
      {steps.length > 1 && <WizardProgress hideLabel />}
      {!isFirst && (
        <div>
          <h3 className="text-sm font-medium">{step.title}</h3>
          {step.description && <p className="mt-0.5 text-xs text-muted-foreground">{step.description}</p>}
        </div>
      )}
      <WizardStepContent />
      <div className="flex justify-end gap-2 pt-2">
        {secondaryAction && <div className="mr-auto">{secondaryAction}</div>}
        <Button type="button" variant="outline" onClick={isFirst ? onClose : back} disabled={isSubmitting}>
          {isFirst ? "Cancelar" : "Voltar"}
        </Button>
        <WizardNext>{isLast ? submitText : "Continuar"}</WizardNext>
      </div>
    </div>
  )
}

/** Wizard no drawer lateral do desktop (`DIR-FE-033`). */
export function WizardSideDrawer<TData>({
  isOpen,
  onClose,
  onOpenChangeComplete,
  title,
  description,
  steps,
  initialData,
  submitText,
  pruneInactive,
  onSubmit,
  secondaryAction,
  children,
}: WizardSideDrawerProps<TData>) {
  const [isDirty, setIsDirty] = React.useState(false)

  return (
    <SideDrawer
      isOpen={isOpen}
      onClose={onClose}
      onOpenChangeComplete={onOpenChangeComplete}
      title={title}
      description={description}
      hasUnsavedChanges={isDirty}
    >
      <Wizard<TData>
        steps={steps}
        initialData={initialData}
        onComplete={onSubmit}
        onClose={onClose}
        onDirtyChange={setIsDirty}
        pruneInactive={pruneInactive}
      >
        {children ?? <WizardSideDrawerLayout onClose={onClose} submitText={submitText} secondaryAction={secondaryAction} />}
      </Wizard>
    </SideDrawer>
  )
}
