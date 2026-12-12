import type { OperationDraft } from "../../../models/operation-input.schema"
import type { OperationOptions } from "../../../models/operation-options.schema"
import type { OperationSeed } from "../../../models/operation-seed.schema"

export interface OperationWizardModalInput {
  isOpen?: boolean
  seed?: OperationSeed
  options?: OperationOptions
  /** Falha ao carregar as opções: o modal mostra o erro no lugar do formulário. */
  loadError?: string
  onClose?: () => void
  onComplete?: (payload: Partial<OperationDraft>) => void | Promise<void>
}

export interface OperationWizardModalProps {
  isOpen: boolean
  seed?: OperationSeed
  options?: OperationOptions
  loadError?: string
  onClose: () => void
  onOpenChangeComplete: (open: boolean) => void
  onComplete: (payload: Partial<OperationDraft>) => void | Promise<void>
}
