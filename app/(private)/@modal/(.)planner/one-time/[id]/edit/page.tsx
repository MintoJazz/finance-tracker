import { notFound, redirect } from "next/navigation";
import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import { getInitialOptions } from "@/features/record-operation/factory";
import { getOneTime } from "@/features/update-one-time/factory";
import { EditOneTimeModalConfig } from "@/features/update-one-time/view";
import { getDeviceViewport } from "@/lib/device";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";
import { getSession } from "@/lib/server/session";

interface Props {
    params: Promise<{ id: string }>;
}

export default async function EditOneTimeModalPage(props: Props) {
    const session = await getSession();
    if (!session) redirect("/login");

    const params = IdParamSchema.safeParse(await props.params);
    if (!params.success) notFound();
    const { id } = params.data;

    const [oneTime, options] = await Promise.all([getOneTime(session, id), getInitialOptions(session)]);
    if (!oneTime.success) {
        console.error("[EditOneTimeModalPage] Falha ao carregar o acordo:", oneTime.error);
        return <ErrorView title="Erro ao abrir o acordo" error={oneTime.error} />;
    }
    if (!options.success) {
        console.error("[EditOneTimeModalPage] Falha ao carregar as opções:", options.error);
        return <ErrorView title="Erro ao abrir o acordo" error={options.error} />;
    }

    const initialViewport = await getDeviceViewport();
    return <ViewContainer initialViewport={initialViewport} data={{ id, oneTime: oneTime.data, options: options.data }} {...EditOneTimeModalConfig} />;
}
