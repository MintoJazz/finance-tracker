import { Archive, FolderPlus, PencilLine } from "lucide-react";
import type { CategoryItemAction } from "./types";

export const CATEGORY_LIST_ACTIONS: CategoryItemAction[] = [
  {
    id: "add-subcategory",
    label: "Nova subcategoria",
    icon: FolderPlus,
    onClick: (ctx) => ctx.onAddSubcategory?.(ctx.item),
    hidden: (ctx) => ctx.item.parentId !== null,
  },
  {
    id: "edit",
    label: "Editar",
    icon: PencilLine,
    onClick: (ctx) => ctx.onEdit?.(ctx.item),
  },
  {
    id: "archive",
    label: "Arquivar",
    icon: Archive,
    variant: "destructive",
    separatorBefore: true,
    onClick: (ctx) => ctx.onArchive?.(ctx.item),
  },
];
