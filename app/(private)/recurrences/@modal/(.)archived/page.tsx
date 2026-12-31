import { redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ArchivedModalConfig } from "@/components/archived/archived-modal";
import { ErrorView } from "@/components/error-view";
import { listArchivedRecurrences } from "@/features/archived-recurrences/factory";
import { ArchivedRecurrencesConfig } from "@/features/archived-recurrences/view";
import { getDeviceViewport } from "@/lib/device";
import { RECURRENCES_HREF } from "@/lib/routes";
import { getSession } from "@/lib/server/session";

export default async function ArchivedRecurrencesModal() {
  const session = await getSession();
  if (!session) redirect("/login");

  const initialViewport = await getDeviceViewport();
  const result = await listArchivedRecurrences(session);
  if (!result.success) {
    console.error("[ArchivedRecurrencesModal] Falha ao carregar recorrências arquivadas:", result.error);
  }

  return (
    <ViewContainer
      initialViewport={initialViewport}
      data={{
        title: "Recorrências Arquivadas",
        description: "Gerencie e recupere suas recorrências arquivadas.",
        closeTo: RECURRENCES_HREF,
        children: result.success ? (
          <ViewContainer initialViewport={initialViewport} data={result.data} {...ArchivedRecurrencesConfig} />
        ) : (
          <ErrorView title="Erro ao carregar recorrências" error={result.error} />
        ),
      }}
      {...ArchivedModalConfig}
    />
  );
}
