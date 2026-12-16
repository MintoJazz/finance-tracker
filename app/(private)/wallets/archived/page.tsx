import { redirect } from "next/navigation";
import { ArchivedPageLayout } from "@/components/archived/archived-page-layout";
import { ErrorView } from "@/components/error-view";
import { listArchivedWallets } from "@/features/archived-wallets/factory";
import { getSession } from "@/lib/server/session";
import { ArchivedWalletsList } from "@/modules/wallets/ui/components/archived-wallets-list";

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

  return (
    <ArchivedPageLayout
      title="Carteiras Arquivadas"
      description="Gerencie e recupere suas carteiras arquivadas." backHref="/wallets"
    >
      <ArchivedWalletsList initialItems={result.data.data} />
    </ArchivedPageLayout>
  );
}
