import { notFound, redirect } from "next/navigation";
import { walletHref } from "@/lib/routes";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";

interface Props {
    params: Promise<{ id: string }>;
}

/** O painel só existe ao lado da lista: aberto direto, leva à página da carteira. */
export default async function WalletPanelDirectPage(props: Props) {
    const params = IdParamSchema.safeParse(await props.params);
    if (!params.success) notFound();
    redirect(walletHref(params.data.id));
}
