import { redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ArchivedModalConfig } from "@/components/archived/archived-modal";
import { ErrorView } from "@/components/error-view";
import { listArchivedInstallments } from "@/features/archived-installments/factory";
import { ArchivedInstallmentsConfig } from "@/features/archived-installments/view";
import { getDeviceViewport } from "@/lib/device";
import { INSTALLMENTS_HREF } from "@/lib/routes";
import { getSession } from "@/lib/server/session";

export default async function ArchivedInstallmentsModal() {
  const session = await getSession();
  if (!session) redirect("/login");

  const initialViewport = await getDeviceViewport();
  const result = await listArchivedInstallments(session);
  if (!result.success) {
    console.error("[ArchivedInstallmentsModal] Falha ao carregar parcelamentos arquivados:", result.error);
  }

  return (
    <ViewContainer
      initialViewport={initialViewport}
      data={{
        title: "Parcelamentos Arquivados",
        description: "Gerencie e recupere seus parcelamentos arquivados.",
        closeTo: INSTALLMENTS_HREF,
        children: result.success ? (
          <ViewContainer initialViewport={initialViewport} data={result.data} {...ArchivedInstallmentsConfig} />
        ) : (
          <ErrorView title="Erro ao carregar parcelamentos" error={result.error} />
        ),
      }}
      {...ArchivedModalConfig}
    />
  );
}
