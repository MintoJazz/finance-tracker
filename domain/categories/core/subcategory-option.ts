import type { SubcategoryOption } from "../models/category.schema";

interface Appearance {
  icon: string | null;
  color: string | null;
}

/** Opção de subcategoria, com a aparência efetiva: a própria ou a da categoria raiz (DIR-ARQ-015). */
export function toSubcategoryOption(raw: {
  id: number;
  parentId: number;
  name: string;
  appearance?: Appearance | null;
  parent?: { id?: number; name: string; appearance?: Appearance | null } | null;
}): SubcategoryOption {
  return {
    id: raw.id,
    parentId: raw.parentId,
    parentName: raw.parent?.name ?? "",
    name: raw.name,
    icon: raw.appearance?.icon ?? raw.parent?.appearance?.icon ?? null,
    color: raw.appearance?.color ?? raw.parent?.appearance?.color ?? null,
  };
}
