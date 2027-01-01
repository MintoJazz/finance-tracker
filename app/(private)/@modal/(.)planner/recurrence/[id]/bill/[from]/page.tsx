import { notFound, redirect } from "next/navigation";
import type { CycleRef } from "@/domain/cycles/models/cycle-ref.schema";
import { getCycleBill } from "@/features/record-cycle-bill/factory";
import { CycleBillParamsSchema } from "@/features/record-cycle-bill/schemas/record-cycle-bill.schema";
import { CycleBillModal } from "@/features/record-cycle-bill/view/modal";
import { getInitialOptions } from "@/features/record-operation/factory";
import { getDeviceViewport } from "@/lib/device";
import { getSession } from "@/lib/server/session";

interface Props {
    params: Promise<{ id: string; from: string }>;
}

export default async function CycleBillModalPage(props: Props) {
    const session = await getSession();
    if (!session) redirect("/login");

    const params = CycleBillParamsSchema.safeParse(await props.params);
    if (!params.success) notFound();
    const cycle: CycleRef = { type: "RECURRENCE", ...params.data };

    const [bill, options] = await Promise.all([getCycleBill(session, cycle), getInitialOptions(session)]);
    const initialViewport = await getDeviceViewport();
    return <CycleBillModal key={`${cycle.id}-${cycle.from}`} cycle={cycle} bill={bill} options={options} initialViewport={initialViewport} />;
}
