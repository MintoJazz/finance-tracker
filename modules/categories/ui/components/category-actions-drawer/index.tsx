"use client";

import * as React from "react";
import type { CategoryItem } from "@/modules/categories/models/category.schema";
import {
  CATEGORY_LIST_ACTIONS,
  type CategoryActionContext,
  type CategoryItemAction,
} from "../../menu-actions";
import { CategoryIcon } from "@/modules/movements/ui/components/category-badge/category-icon";
import { getCategoryTheme } from "@/modules/movements/ui/components/category-badge";
import { cn } from "@/lib/utils";
import { DrawerHeader, EntityDrawer } from "@/components/entity-drawer";

export interface CategoryActionsDrawerProps {
  category?: CategoryItem | null;
  context?: CategoryActionContext;
  actions?: CategoryItemAction[];
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactElement | null;
}

/** Categoria não tem valor: o cabeçalho fica com imagem, nome e o tipo. */
export function CategoryActionsDrawer({
  category,
  context,
  actions = CATEGORY_LIST_ACTIONS,
  open,
  onOpenChange,
  trigger,
}: CategoryActionsDrawerProps) {
  const itemContext = React.useMemo(
    () => (category && context ? { ...context, item: category } : undefined),
    [category, context]
  );
  const theme = getCategoryTheme(category?.appearance?.color ?? category?.color);

  return (
    <EntityDrawer open={open} onOpenChange={onOpenChange} trigger={trigger}>
      {category && (
        <DrawerHeader>
          <DrawerHeader.Leading>
            <div
              style={theme.style}
              className={cn(
                "flex size-12 items-center justify-center rounded-[12px]",
                theme.palette ? cn(theme.palette.bg, theme.palette.text) : "bg-muted text-foreground"
              )}
            >
              <CategoryIcon name={category.appearance?.icon ?? category.icon} className="size-6" />
            </div>
          </DrawerHeader.Leading>
          <DrawerHeader.Title>{category.name}</DrawerHeader.Title>
          <DrawerHeader.Meta>
            <DrawerHeader.Context>
              {category.parentId ? "Subcategoria" : "Categoria principal"}
            </DrawerHeader.Context>
          </DrawerHeader.Meta>
        </DrawerHeader>
      )}
      <EntityDrawer.Actions actions={actions} context={itemContext} />
      <EntityDrawer.DangerActions actions={actions} context={itemContext} />
    </EntityDrawer>
  );
}

export default CategoryActionsDrawer;
