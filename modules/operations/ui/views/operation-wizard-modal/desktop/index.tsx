"use client"

import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ErrorView } from "@/components/error-view"
import {
  OperationWizardContent,
  OperationWizardProvider,
} from "@/modules/operations/ui/components/operation-wizard"
import type { OperationWizardModalProps } from "../types"

export default function OperationWizardModalViewDesktop({
  isOpen,
  seed,
  options,
  loadError,
  onClose,
  onOpenChangeComplete,
  onComplete,
}: OperationWizardModalProps) {
  const content = (
    <OperationWizardContent
      viewport="desktop"
      onComplete={onComplete}
      onClose={onClose}
    />
  )

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
      onOpenChangeComplete={onOpenChangeComplete}
    >
      <DialogContent className="sm:max-w-160 md:max-w-2xl max-h-[88dvh] flex flex-col overflow-hidden p-5 gap-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Nova Operação Financeira</DialogTitle>
          <DialogDescription>
            Preencha os passos da operação financeira.
          </DialogDescription>
        </DialogHeader>

        {loadError ? (
          <ErrorView title="Erro ao abrir nova operação" error={loadError} />
        ) : options ? (
          <OperationWizardProvider lookups={options} seed={seed}>
            {content}
          </OperationWizardProvider>
        ) : (
          content
        )}
      </DialogContent>
    </Dialog>
  )
}
