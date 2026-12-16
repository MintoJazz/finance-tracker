import { redirect } from "next/navigation";
import { ArchivedPageLayout } from "@/components/archived/archived-page-layout";
import { ErrorView } from "@/components/error-view";
import { listArchivedWallets } from "@/features/archived-wallets/factory";
import { ViewContainer } from "@/components/adaptive";
import { ArchivedWalletsConfig } from "@/features/archived-wallets/views/archived-wallets";
import { getDeviceViewport } from "@/lib/device";
import { getSession } from "@/lib/server/session";

export default async function ArchivedWalletsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const result = await listArchivedWallets(session, { page: 1, pageSize: 50 });
  if (!result.success) {
    console.error("[ArchivedWalletsPage] Falha ao carregar carteiras arquivadas:", result.error);
    return (
      <ArchivedPageLayout title="Carteiras Arquivadas" backHref="/wallets">
        <ErrorView title="Erro ao carregar carteiras" error={result.error} />
      </ArchivedPageLayout>
    );
  }

  const initialViewport = await getDeviceViewport();
  return (
    <ArchivedPageLayout
      title="Carteiras Arquivadas"
      description="Gerencie e recupere suas carteiras arquivadas." backHref="/wallets"
    >
      <ViewContainer
        initialViewport={initialViewport}
        data={result.data.data}
        {...ArchivedWalletsConfig}
      />
    </ArchivedPageLayout>
  );
}
