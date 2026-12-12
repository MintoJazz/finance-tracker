"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { categoryHref } from "@/lib/routes";
import { useMasterDetail } from "@/components/master-detail";
import { useConfirmAction, type ConfirmActionMessages } from "@/hooks/use-confirm-action";
import {
  type CategorySummary,
  type CategoryTreeDTO,
} from "@/modules/categories/models/category.schema";
import type { CategoriesMasterMobileProps } from "../types";
import type { CategoryActionContext } from "@/modules/categories/ui/menu-actions";
import { archiveCategoryAction } from "@/modules/categories/ui/actions/archive-category.action";
import { archiveSubcategoryAction } from "@/modules/categories/ui/actions/archive-subcategory.action";
import { useCategoriesMasterList } from "../hooks/use-categories-master-list";

const ARCHIVE_MESSAGES: ConfirmActionMessages<CategorySummary> = {
    successTitle: "Categoria arquivada",
    successDescription: (item) => `A categoria "${item.name}" foi arquivada com sucesso.`,
    errorTitle: "Erro ao arquivar categoria",
};

export function useMobileCategoriesMaster(
  data: CategoryTreeDTO
): CategoriesMasterMobileProps {
  const router = useRouter();
  const { closeMaster } = useMasterDetail();
  const listProps = useCategoriesMasterList(data);

  const [activeCategoryForActions, setActiveCategoryForActions] =
    React.useState<CategorySummary | null>(null);
  const [isActionsDrawerOpen, setIsActionsDrawerOpen] = React.useState(false);
  const [targetCategory, setTargetCategory] = React.useState<CategorySummary | null>(null);

  const { context: baseArchiveContext, open: triggerArchive } = useConfirmAction<CategorySummary>({
    action: (category) =>
      category.parentId === null
        ? archiveCategoryAction({ id: category.id })
        : archiveSubcategoryAction({ id: category.id }),
    messages: ARCHIVE_MESSAGES,
    onSuccess: () => router.refresh(),
  });

  const onArchive = React.useCallback(
    (cat: CategorySummary) => {
      setIsActionsDrawerOpen(false);
      setTargetCategory(cat);
      triggerArchive(cat);
    },
    [triggerArchive]
  );

  const onOpenAddModal = React.useCallback(() => {
    router.push("/categories/create");
  }, [router]);

  const actionContext = React.useMemo<CategoryActionContext>(
    () => ({
      onAddSubcategory: (cat: CategorySummary) => {
        setIsActionsDrawerOpen(false);
        router.push(`/categories/create?parentId=${cat.id}`);
      },
      onEdit: (cat: CategorySummary) => {
        setIsActionsDrawerOpen(false);
        router.push(`${categoryHref(cat.id)}/edit`);
      },
      onArchive,
    }),
    [router, onArchive]
  );

  const handleOpenActions = (category: CategorySummary) => {
    setActiveCategoryForActions(category);
    setIsActionsDrawerOpen(true);
  };

  const handleCloseActions = () => {
    setIsActionsDrawerOpen(false);
    setActiveCategoryForActions(null);
  };

  const archiveContext = React.useMemo(
    () => ({
      ...baseArchiveContext,
      categoryName: targetCategory?.name ?? baseArchiveContext.entityName,
      isSubcategory: Boolean(targetCategory && targetCategory.parentId !== null),
      onClose: () => {
        baseArchiveContext.onClose();
        setTargetCategory(null);
      },
    }),
    [baseArchiveContext, targetCategory]
  );

  return {
    data,
    ...listProps,
    activeCategoryForActions,
    isActionsDrawerOpen,
    onOpenAddModal,
    actionContext,
    archiveContext,
    onOpenActions: handleOpenActions,
    onCloseActions: handleCloseActions,
    onCloseMaster: closeMaster,
  };
}
