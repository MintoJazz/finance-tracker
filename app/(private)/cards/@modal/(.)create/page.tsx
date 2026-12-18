import { redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { CreateCardModalConfig } from "@/features/create-card/view";
import { getDeviceViewport } from "@/lib/device";
import { getSession } from "@/lib/server/session";

export default async function CreateCardModalPage() {
    const session = await getSession();
    if (!session) redirect("/login");

    const initialViewport = await getDeviceViewport();
    return <ViewContainer initialViewport={initialViewport} data={{}} {...CreateCardModalConfig} />;
}
