"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { categoryHref } from "@/lib/routes";
import { X, ArrowRight, ArrowLeft, MoreVertical } from "lucide-react";
import { format, isValid, parse } from "date-fns";
import type { DateRange } from "react-day-picker";
import { Button } from "@/components/ui/button";
import { ArchivedBadge } from "@/components/archived/archived-badge";
import { useMasterDetail } from "@/components/master-detail";
import { useConfirmAction, type ConfirmActionMessages } from "@/hooks/use-confirm-action";
import { useIsMobile } from "@/hooks/use-mobile";
import { EntityIcon, getEntityColorTheme } from "@/components/entity-avatar";
import type { CategoryPageInfo } from "@/modules/categories/models/category-tab.schema";
import type { CategorySummary } from "@/modules/categories/models/category.schema";
import { CategoriesMasterFilter } from "@/modules/categories/ui/components/categories-master-filter";
import { CategoryActionsDrawer } from "@/modules/categories/ui/components/category-actions-drawer";
import { ActionsMenu } from "@/components/actions/menu";
import {
  CATEGORY_LIST_ACTIONS,
  type CategoryActionContext,
} from "@/modules/categories/ui/menu-actions";
import { archiveCategoryAction } from "@/modules/categories/ui/actions/archive-category.action";
import { archiveSubcategoryAction } from "@/modules/categories/ui/actions/archive-subcategory.action";
import {
  ArchiveCategoryModalViewDesktop,
  ArchiveCategoryModalViewMobile,
} from "@/modules/categories/ui/views/archive-category-modal";
import { cn } from "@/lib/utils";

export interface CategoryDetailHeaderProps {
  basicInfo: CategoryPageInfo;
  category?: CategorySummary | null;
  className?: string;
}

export function CategoryDetailHeader({
  basicInfo,
  category,
  className,
}: CategoryDetailHeaderProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { openMaster } = useMasterDetail();

  const isCategorySelected = Boolean(basicInfo.id);

  const handleClearSelection = () => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("tab");
    const query = params.toString() ? `?${params.toString()}` : "";
    router.push(`/categories${query}`);
  };

  const handleNavigateParent = () => {
    if (basicInfo.parentId) {
      const params = new URLSearchParams(searchParams.toString());
      const query = params.toString() ? `?${params.toString()}` : "";
      router.push(`${categoryHref(basicInfo.parentId)}${query}`);
    } else {
      handleClearSelection();
    }
  };

  const dateRange: DateRange = React.useMemo(() => {
    const fromParam = searchParams.get("from");
    const toParam = searchParams.get("to");

    let from = basicInfo.period.from;
    let to = basicInfo.period.to;

    if (fromParam) {
      const parsed = parse(fromParam, "yyyy-MM-dd", new Date());
      if (isValid(parsed)) from = parsed;
    }
    if (toParam) {
      const parsed = parse(toParam, "yyyy-MM-dd", new Date());
      if (isValid(parsed)) to = parsed;
    }

    return { from, to };
  }, [searchParams, basicInfo.period]);

  const handleDateRangeChange = (range: DateRange | undefined) => {
    const params = new URLSearchParams(searchParams.toString());
    if (range?.from) {
      params.set("from", format(range.from, "yyyy-MM-dd"));
    } else {
      params.delete("from");
    }
    if (range?.to) {
      params.set("to", format(range.to, "yyyy-MM-dd"));
    } else {
      params.delete("to");
    }
    router.push(`?${params.toString()}`);
  };

  const categoryIcon = basicInfo.icon;
  const theme = isCategorySelected ? getEntityColorTheme(basicInfo.color) : null;

  const rowLikeCategory: CategorySummary | null = React.useMemo(() => {
    // Arquivada abre só para consulta: restaurar fica na lista de arquivadas
    if (!basicInfo.id || basicInfo.isArchived) return null;
    return (
      category ?? {
        id: basicInfo.id,
        name: basicInfo.name,
        icon: basicInfo.icon ?? null,
        color: basicInfo.color ?? null,
        amount: 0,
        isArchived: false,
        parentId: basicInfo.parentId ?? null,
        childrenCount: 0,
        children: [],
      }
    );
  }, [basicInfo, category]);

  const isMobile = useIsMobile();
  const [targetCategory, setTargetCategory] = React.useState<CategorySummary | null>(null);

  const archiveMessages = React.useMemo<ConfirmActionMessages<CategorySummary>>(() => {
    const label = basicInfo.parentId ? "Subcategoria" : "Categoria";
    return {
      successTitle: `${label} arquivada`,
      successDescription: (item) => `A ${label.toLowerCase()} "${item.name}" foi arquivada com sucesso.`,
      errorTitle: `Erro ao arquivar ${label.toLowerCase()}`,
    };
  }, [basicInfo.parentId]);

  const { context: baseArchiveContext, open: triggerArchive } = useConfirmAction<CategorySummary>({
    action: (cat) =>
      cat.parentId
        ? archiveSubcategoryAction({ id: cat.id })
        : archiveCategoryAction({ id: cat.id }),
    messages: archiveMessages,
    onSuccess: () => router.push("/categories"),
  });

  const onArchive = React.useCallback(
    (cat: CategorySummary) => {
      setTargetCategory(cat);
      triggerArchive(cat);
    },
    [triggerArchive]
  );

  const actionContext = React.useMemo<CategoryActionContext>(
    () => ({
      onAddSubcategory: (cat: CategorySummary) => {
        router.push(`/categories/create?parentId=${cat.id}`);
      },
      onEdit: (cat: CategorySummary) => {
        router.push(`${categoryHref(cat.id)}/edit`);
      },
      onArchive,
    }),
    [router, onArchive]
  );

  const archiveContext = React.useMemo(
    () => ({
      ...baseArchiveContext,
      categoryName: targetCategory?.name ?? baseArchiveContext.entityName ?? basicInfo.name,
      isSubcategory: Boolean(
        (targetCategory && targetCategory.parentId !== null) || basicInfo.parentId !== null
      ),
      onClose: () => {
        baseArchiveContext.onClose();
        setTargetCategory(null);
      },
    }),
    [baseArchiveContext, targetCategory, basicInfo.name, basicInfo.parentId]
  );

  return (
    <div className={cn("flex flex-col gap-3 w-full", className)}>
      {/* ======================================================== */}
      {/* 1. SEÇÃO EXCLUSIVA MOBILE (< md)                         */}
      {/* ======================================================== */}
      <div className="flex flex-col gap-2.5 w-full md:hidden">
        {/* Linha 1 Mobile: Breadcrumb e botão para abrir a lista Master */}
        <div className="flex items-center justify-between w-full">
          {isCategorySelected ? (
            <button
              type="button"
              onClick={handleNavigateParent}
              className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors truncate max-w-[70%]"
            >
              <ArrowLeft className="size-3.5 shrink-0" />
              <span className="truncate">
                {basicInfo.parentName
                  ? `Todas as categorias › ${basicInfo.parentName}`
                  : "Todas as categorias"}
              </span>
            </button>
          ) : (
            <span className="text-xs font-medium text-muted-foreground">
              Categorias
            </span>
          )}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={openMaster}
            className="h-7 px-2 text-xs font-medium text-muted-foreground hover:text-foreground gap-1.5 -mr-1"
          >
            <span>Ver Categorias</span>
            <ArrowRight className="size-3.5" />
          </Button>
        </div>

        {/* Linha 2 Mobile: Título/Ícone à esquerda e Botão de Ações à direita */}
        <div className="flex items-center justify-between gap-2 w-full">
          <div className="flex items-center gap-2 min-w-0">
            {theme && categoryIcon && (
              <div
                style={theme.style}
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-lg border",
                  theme.palette
                    ? cn(theme.palette.bg, theme.palette.text, theme.palette.border ?? "border-border/40")
                    : "border-border/40 bg-muted/70 text-foreground"
                )}
              >
                <EntityIcon name={categoryIcon} className="size-3.5" />
              </div>
            )}
            <h1 className="text-lg font-semibold tracking-tight text-foreground truncate">
              {basicInfo.name}
            </h1>
            {basicInfo.isArchived && <ArchivedBadge feminine size="sm" />}
          </div>

          {rowLikeCategory && (
            <CategoryActionsDrawer
              category={rowLikeCategory}
              context={actionContext}
              trigger={
                <Button
                  type="button"
                  variant="outline"
                  size="icon-xs"
                  className="size-8 shrink-0 text-muted-foreground hover:text-foreground"
                  aria-label="Ações da categoria"
                >
                  <MoreVertical className="size-4" />
                </Button>
              }
            />
          )}
        </div>

        {/* Linha 3 Mobile: Seletor de Período (apenas no mobile, pois no desktop está na barra fixa à direita) */}
        <div className="w-full">
          <CategoriesMasterFilter
            dateRange={dateRange}
            onChangeDateRange={handleDateRangeChange}
            isMobile={true}
            className="w-full h-8"
          />
        </div>
      </div>

      {/* ======================================================== */}
      {/* 2. SEÇÃO EXCLUSIVA DESKTOP (>= md)                        */}
      {/* ======================================================== */}
      <div className="hidden md:flex items-center justify-between w-full">
        {/* Esquerda: Botão limpar (se categoria selecionada) + Ícone + Título */}
        <div className="flex items-center gap-2.5 min-w-0">
          {isCategorySelected && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="size-8 text-muted-foreground hover:text-foreground -ml-1 shrink-0"
              onClick={handleClearSelection}
              aria-label="Limpar seleção de categoria"
              title="Voltar para visão geral"
            >
              <X className="size-4" />
            </Button>
          )}

          {theme && categoryIcon && (
            <div
              style={theme.style}
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-lg border",
                theme.palette
                  ? cn(theme.palette.bg, theme.palette.text, theme.palette.border ?? "border-border/40")
                  : "border-border/40 bg-muted/70 text-foreground"
              )}
            >
              <EntityIcon name={categoryIcon} className="size-4" />
            </div>
          )}

          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="text-xl font-semibold tracking-tight text-foreground truncate">
                {basicInfo.name}
              </h1>
              {basicInfo.isArchived && <ArchivedBadge feminine size="sm" />}
            </div>
            <p className="text-xs text-muted-foreground truncate">
              {isCategorySelected
                ? basicInfo.scope === "ROOT"
                  ? "Categoria principal • Indicadores, subcategorias e lançamentos"
                  : "Subcategoria • Indicadores e lançamentos detalhados"
                : "Visão consolidada de todas as categorias cadastradas"}
            </p>
          </div>
        </div>

        {/* Direita: Ações da Categoria no Desktop */}
        {rowLikeCategory && (
          <div className="flex items-center gap-2 shrink-0">
            <ActionsMenu
              actions={CATEGORY_LIST_ACTIONS}
              context={{ ...actionContext, item: rowLikeCategory }}
              trigger={
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  className="size-8 text-muted-foreground hover:text-foreground"
                  aria-label="Opções da categoria"
                >
                  <MoreVertical className="size-4" />
                </Button>
              }
            />
          </div>
        )}
      </div>

      {isMobile ? (
        <ArchiveCategoryModalViewMobile {...archiveContext} />
      ) : (
        <ArchiveCategoryModalViewDesktop {...archiveContext} />
      )}
    </div>
  );
}

export default CategoryDetailHeader;
