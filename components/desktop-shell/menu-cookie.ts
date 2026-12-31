export const MENU_COOKIE_NAME = "menu_open"
export const MENU_COOKIE_MAX_AGE = 60 * 60 * 24 * 365

/** Sem escolha gravada, o menu começa aberto. */
export const readMenuPreference = (value: string | undefined) => value !== "false"
