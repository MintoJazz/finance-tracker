import { redirect } from "next/navigation";
import { SessionHandler } from "@/modules/auth/infra/handlers/session.handler";
import { StatementPlaygroundView } from "@/modules/movements/ui/playground/statement-playground-view";

export const metadata = {
    title: "Playground de Extratos | Finance Tracker",
    description: "Playground interativo para os extratos genéricos de movimentações",
};

export default async function StatementPlaygroundPage() {
    const session = await SessionHandler.getSession();
    if (!session) redirect("/login");

    return <StatementPlaygroundView />;
}

