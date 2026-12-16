import { redirect } from "next/navigation";
import { ArchivedSheet } from "@/components/archived/archived-sheet";
import { ErrorView } from "@/components/error-view";
import { listArchivedWallets } from "@/features/archived-wallets/factory";
import { ViewContainer } from "@/components/adaptive";
import { ArchivedWalletsConfig } from "@/features/archived-wallets/views/archived-wallets";
import { getDeviceViewport } from "@/lib/device";
import { getSession } from "@/lib/server/session";

export default async function ArchivedWalletsModal() {
  const session = await getSession();
  if (!session) redirect("/login");

  const result = await listArchivedWallets(session, { page: 1, pageSize: 50 });
  if (!result.success) {
    console.error("[ArchivedWalletsModal] Falha ao carregar carteiras arquivadas:", result.error);
    return (
      <ArchivedSheet title="Carteiras Arquivadas">
        <ErrorView title="Erro ao carregar carteiras" error={result.error} />
      </ArchivedSheet>
    );
  }

  const initialViewport = await getDeviceViewport();
  return (
    <ArchivedSheet
      title="Carteiras Arquivadas"
      description="Gerencie e recupere suas carteiras arquivadas."
    >
      <ViewContainer
        initialViewport={initialViewport}
        data={result.data.data}
        {...ArchivedWalletsConfig}
      />
    </ArchivedSheet>
  );
}
