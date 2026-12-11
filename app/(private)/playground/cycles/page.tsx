import { redirect } from "next/navigation";
import { SessionHandler } from "@/modules/auth/infra/handlers/session.handler";
import { CycleListPlaygroundView } from "@/modules/cycles/ui/playground/cycle-list-playground-view";

export const metadata = {
    title: "Playground de Ciclos | Finance Tracker",
    description: "Playground interativo da lista canônica de ciclos",
};

export default async function CycleListPlaygroundPage() {
    const session = await SessionHandler.getSession();
    if (!session) redirect("/login");

    return <CycleListPlaygroundView />;
}
