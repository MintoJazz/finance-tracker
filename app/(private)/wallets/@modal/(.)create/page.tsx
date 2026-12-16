import { redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { getDeviceViewport } from "@/lib/device";
import { getSession } from "@/lib/server/session";
import { CreateWalletModalConfig } from "@/features/create-wallet/views/create-wallet-modal";

export default async function CreateWalletModalPage() {
    const session = await getSession();
    if (!session) redirect("/login");

    const initialViewport = await getDeviceViewport();
    return <ViewContainer initialViewport={initialViewport} data={{}} {...CreateWalletModalConfig} />;
}
