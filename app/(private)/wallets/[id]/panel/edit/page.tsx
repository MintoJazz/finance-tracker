import { notFound, redirect } from "next/navigation";
import { walletHref } from "@/lib/routes";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";

interface Props {
    params: Promise<{ id: string }>;
}

/** Aberta direto, a edição do painel leva à edição na página da carteira. */
export default async function EditWalletPanelDirectPage(props: Props) {
    const params = IdParamSchema.safeParse(await props.params);
    if (!params.success) notFound();
    redirect(`${walletHref(params.data.id)}/edit`);
}
