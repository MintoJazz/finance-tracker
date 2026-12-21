import { redirect } from "next/navigation";
import { ArchivedSheet } from "@/components/archived/archived-sheet";
import { ErrorView } from "@/components/error-view";
import { listArchivedRecurrences } from "@/features/archived-recurrences/factory";
import { getSession } from "@/lib/server/session";
import { ArchivedRecurrencesList } from "@/modules/recurrences/ui/components/archived-recurrences-list";

export default async function ArchivedRecurrencesModal() {
    const session = await getSession();
    if (!session) redirect("/login");

    const result = await listArchivedRecurrences(session);
    if (!result.success) {
        console.error("[ArchivedRecurrencesModal] Falha ao carregar recorrências arquivadas:", result.error);
        return (
            <ArchivedSheet title="Recorrências Arquivadas">
                <ErrorView title="Erro ao carregar recorrências" error={result.error} />
            </ArchivedSheet>
        );
    }

    return (
        <ArchivedSheet
            title="Recorrências Arquivadas"
            description="Gerencie e recupere suas recorrências arquivadas."
        >
            <ArchivedRecurrencesList initialItems={result.data} />
        </ArchivedSheet>
    );
}
