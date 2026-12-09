import { redirect } from "next/navigation";
import { SessionHandler } from "@/modules/auth/infra/handlers/session.handler";
import { ViewContainer } from "@/components/adaptive";
import { CreateCardModalConfig } from "@/modules/cards/ui/views/create-card-modal";
import { getDeviceViewport } from "@/lib/device";

export default async function CreateCardModalPage() {
    const session = await SessionHandler.getSession();
    if (!session) redirect("/login");

    const initialViewport = await getDeviceViewport();
    return <ViewContainer initialViewport={initialViewport} data={{}} {...CreateCardModalConfig} />;
}
