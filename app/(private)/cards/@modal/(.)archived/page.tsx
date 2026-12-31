import { redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ArchivedModalConfig } from "@/components/archived/archived-modal";
import { ErrorView } from "@/components/error-view";
import { listArchivedCards } from "@/features/archived-cards/factory";
import { ArchivedCardsConfig } from "@/features/archived-cards/view";
import { getDeviceViewport } from "@/lib/device";
import { CARDS_HREF } from "@/lib/routes";
import { getSession } from "@/lib/server/session";

export default async function ArchivedCardsModal() {
  const session = await getSession();
  if (!session) redirect("/login");

  const initialViewport = await getDeviceViewport();
  const result = await listArchivedCards(session, { page: 1, pageSize: 50 });
  if (!result.success) {
    console.error("[ArchivedCardsModal] Falha ao carregar cartões arquivados:", result.error);
  }

  return (
    <ViewContainer
      initialViewport={initialViewport}
      data={{
        title: "Cartões Arquivados",
        description: "Gerencie e recupere seus cartões arquivados.",
        closeTo: CARDS_HREF,
        children: result.success ? (
          <ViewContainer initialViewport={initialViewport} data={result.data.data} {...ArchivedCardsConfig} />
        ) : (
          <ErrorView title="Erro ao carregar cartões" error={result.error} />
        ),
      }}
      {...ArchivedModalConfig}
    />
  );
}
