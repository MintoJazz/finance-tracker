import { Archive, ArchiveRestore, ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Edit } from "lucide-react";
import { operationHref } from "@/modules/operations/ui";
import type { WalletProfileCommand, WalletProfileCommandContext } from "./types";

/** Nova operação com a carteira já escolhida. */
function walletOperationHref(nature: "PAY" | "RECEIVE", wallet: WalletProfileCommandContext["item"]) {
  return operationHref({ nature, custodyBalanceId: wallet.id, custodyType: "WALLET" });
}

export const WALLET_PROFILE_COMMANDS: WalletProfileCommand[] = [
  {
    id: "income",
    globalId: "receive",
    label: "Receber",
    icon: ArrowDownLeft,
    disabled: (ctx) => ctx.item.isArchived,
    href: (ctx) => walletOperationHref("RECEIVE", ctx.item),
  },
  {
    id: "expense",
    globalId: "pay",
    label: "Pagar",
    icon: ArrowUpRight,
    disabled: (ctx) => ctx.item.isArchived,
    href: (ctx) => walletOperationHref("PAY", ctx.item),
  },
  {
    id: "transfer",
    label: "Transferir",
    icon: ArrowLeftRight,
    disabled: (ctx) => ctx.item.isArchived,
    onClick: (ctx) => ctx.onTransfer?.(ctx.item),
    // Ainda não há operação de transferência
    hidden: (ctx) => !ctx.onTransfer,
  },
  {
    id: "edit",
    label: "Editar",
    icon: Edit,
    // Carteira arquivada não é editável (DIR-DOM-010).
    hidden: (ctx) => ctx.item.isArchived,
    href: (ctx) => ctx.editHref(ctx.item),
  },
  {
    id: "archive",
    label: "Arquivar",
    icon: Archive,
    variant: "destructive",
    hidden: (ctx) => ctx.item.isArchived,
    onClick: (ctx) => ctx.onArchive(ctx.item),
  },
  {
    id: "restore",
    label: "Desarquivar",
    icon: ArchiveRestore,
    hidden: (ctx) => !ctx.item.isArchived,
    onClick: (ctx) => ctx.onRestore(ctx.item),
  },
];
