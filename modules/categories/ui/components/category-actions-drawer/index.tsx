"use client";

import * as React from "react";
import type { CategorySummary } from "@/modules/categories/models/category.schema";
import {
  CATEGORY_LIST_ACTIONS,
  type CategoryActionContext,
  type CategoryItemAction,
} from "../../menu-actions";
import { EntityAvatar } from "@/components/entity-avatar";
import { DrawerHeader, EntityDrawer } from "@/components/entity-drawer";

export interface CategoryActionsDrawerProps {
  category?: CategorySummary | null;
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

  return (
    <EntityDrawer open={open} onOpenChange={onOpenChange} trigger={trigger}>
      {category && (
        <DrawerHeader>
          <DrawerHeader.Leading>
            <EntityAvatar name={category.name} icon={category.icon} color={category.color} size="xl" />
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
