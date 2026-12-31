import { redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ArchivedModalConfig } from "@/components/archived/archived-modal";
import { ErrorView } from "@/components/error-view";
import { listArchivedWallets } from "@/features/archived-wallets/factory";
import { ArchivedWalletsConfig } from "@/features/archived-wallets/view";
import { getDeviceViewport } from "@/lib/device";
import { WALLETS_HREF } from "@/lib/routes";
import { getSession } from "@/lib/server/session";

export default async function ArchivedWalletsModal() {
  const session = await getSession();
  if (!session) redirect("/login");

  const initialViewport = await getDeviceViewport();
  const result = await listArchivedWallets(session, { page: 1, pageSize: 50 });
  if (!result.success) {
    console.error("[ArchivedWalletsModal] Falha ao carregar carteiras arquivadas:", result.error);
  }

  return (
    <ViewContainer
      initialViewport={initialViewport}
      data={{
        title: "Carteiras Arquivadas",
        description: "Gerencie e recupere suas carteiras arquivadas.",
        closeTo: WALLETS_HREF,
        children: result.success ? (
          <ViewContainer initialViewport={initialViewport} data={result.data.data} {...ArchivedWalletsConfig} />
        ) : (
          <ErrorView title="Erro ao carregar carteiras" error={result.error} />
        ),
      }}
      {...ArchivedModalConfig}
    />
  );
}
