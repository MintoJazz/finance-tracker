/** Ponte até os módulos migrarem para `@/components/entity-avatar` (DIR-FE-024); não usar em código novo. */
export {
    ENTITY_COLOR_PALETTES as CATEGORY_COLOR_PALETTES,
    getEntityColorTheme as getCategoryTheme,
    type EntityColorTheme as CategoryColorTheme,
} from "@/components/entity-avatar";
