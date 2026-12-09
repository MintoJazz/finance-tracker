import { redirect } from "next/navigation";
import { SessionHandler } from "@/modules/auth/infra/handlers/session.handler";
import { ViewContainer } from "@/components/adaptive";
import { CreateWalletModalConfig } from "@/modules/wallets/ui/views/create-wallet-modal";
import { getDeviceViewport } from "@/lib/device";

export default async function CreateWalletModalPage() {
    const session = await SessionHandler.getSession();
    if (!session) redirect("/login");

    const initialViewport = await getDeviceViewport();
    return <ViewContainer initialViewport={initialViewport} data={{}} {...CreateWalletModalConfig} />;
}
