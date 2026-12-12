import { redirect } from "next/navigation"
import { ViewContainer } from "@/components/adaptive"
import { getDeviceViewport } from "@/lib/device"
import { SessionHandler } from "@/modules/auth/infra/handlers/session.handler"
import { parseOperationSeedFromSearchParams } from "@/modules/operations/models/operation-seed.schema"
import { OperationOptionsFactory } from "@/modules/operations/infra/factories/operation-options.factory"
import { OperationWizardModalConfig } from "@/modules/operations/ui/views/operation-wizard-modal"

export interface NewOperationModalPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}

export default async function NewOperationModalPage(
  props: NewOperationModalPageProps
) {
  const session = await SessionHandler.getSession()
  if (!session) redirect("/login")

  const rawSearchParams = (await props.searchParams) ?? {}
  const seed = parseOperationSeedFromSearchParams(rawSearchParams)

  const optionsResult =
    await OperationOptionsFactory.makeGetOperationOptionsUseCase().execute({ session })

  // Sem as opções não há o que lançar: o modal abre com o erro no lugar do formulário
  if (!optionsResult.success) {
    console.error("[NewOperationModalPage] Falha ao carregar opções:", optionsResult.error)
  }

  const initialViewport = await getDeviceViewport()

  return (
    <ViewContainer
      key={`op-modal-${seed.nature ?? "none"}-${seed.custodyBalanceId ?? "0"}`}
      initialViewport={initialViewport}
      data={{ seed, options: optionsResult.data, loadError: optionsResult.error }}
      {...OperationWizardModalConfig}
    />
  )
}
