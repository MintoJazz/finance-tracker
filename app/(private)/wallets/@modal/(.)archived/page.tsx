import { redirect } from "next/navigation";
import { ArchivedSheet } from "@/components/archived/archived-sheet";
import { ErrorView } from "@/components/error-view";
import { listArchivedWallets } from "@/features/archived-wallets/factory";
import { getSession } from "@/lib/server/session";
import { ArchivedWalletsList } from "@/modules/wallets/ui/components/archived-wallets-list";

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

  return (
    <ArchivedSheet
      title="Carteiras Arquivadas"
      description="Gerencie e recupere suas carteiras arquivadas."
    >
      <ArchivedWalletsList initialItems={result.data.data} />
    </ArchivedSheet>
  );
}
