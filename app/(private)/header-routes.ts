import { defineRoutes } from "@/components/header/define-routes"

/**
 * Rotas do cabeçalho (breadcrumb e título mobile), com os rótulos de cada tela.
 * O vocabulário de domínio mora aqui, em `app/`, e o cabeçalho global só recebe o mapa (`DIR-FE-031`).
 * `label` vazio mostra o esqueleto até o hook do perfil informar o nome (`useBreadcrumbLabel`).
 */
export const headerRoutes = defineRoutes({
  wallets: { pattern: "/wallets", label: "Carteiras" },
  walletsArchived: { pattern: "/wallets/archived", label: "Carteiras arquivadas", parent: "wallets" },
  walletCreate: { pattern: "/wallets/create", label: "Nova carteira", parent: "wallets" },
  walletProfile: { pattern: "/wallets/[id]", label: "", parent: "wallets" },
  // O painel abre ao lado da lista: o cabeçalho continua o dela.
  walletPanel: { pattern: "/wallets/[id]/panel", label: "Carteiras" },
  walletPanelEdit: { pattern: "/wallets/[id]/panel/edit", label: "Carteiras" },
  walletEdit: { pattern: "/wallets/[id]/edit", label: "Editar", parent: "walletProfile" },

  cards: { pattern: "/cards", label: "Cartões" },
  cardsArchived: { pattern: "/cards/archived", label: "Cartões arquivados", parent: "cards" },
  cardCreate: { pattern: "/cards/create", label: "Novo cartão", parent: "cards" },
  cardProfile: { pattern: "/cards/[id]", label: "", parent: "cards" },
  cardPanel: { pattern: "/cards/[id]/panel", label: "Cartões" },
  cardPanelEdit: { pattern: "/cards/[id]/panel/edit", label: "Cartões" },
  cardPanelAdjustLimit: { pattern: "/cards/[id]/panel/adjust-limit", label: "Cartões" },
  cardPanelAdjustDeadlines: { pattern: "/cards/[id]/panel/adjust-deadlines", label: "Cartões" },
  cardEdit: { pattern: "/cards/[id]/edit", label: "Editar", parent: "cardProfile" },
  cardAdjustLimit: { pattern: "/cards/[id]/adjust-limit", label: "Ajustar limite", parent: "cardProfile" },
  cardAdjustDeadlines: { pattern: "/cards/[id]/adjust-deadlines", label: "Ajustar prazos", parent: "cardProfile" },

  planner: { pattern: "/planner", label: "Planner" },

  recurrences: { pattern: "/recurrences", label: "Recorrências" },
  recurrenceCreate: { pattern: "/recurrences/create", label: "Nova recorrência", parent: "recurrences" },
  recurrenceArchived: { pattern: "/recurrences/archived", label: "Recorrências Arquivadas", parent: "recurrences" },
  recurrenceProfile: { pattern: "/recurrences/[id]", label: "", parent: "recurrences" },
  recurrencePanel: { pattern: "/recurrences/[id]/panel", label: "Recorrências" },
  recurrencePanelEdit: { pattern: "/recurrences/[id]/panel/edit", label: "Recorrências" },
  recurrencePanelAdjustAmount: { pattern: "/recurrences/[id]/panel/adjust-amount", label: "Recorrências" },
  recurrencePanelAdjustDeadlines: { pattern: "/recurrences/[id]/panel/adjust-deadlines", label: "Recorrências" },
  recurrenceEdit: { pattern: "/recurrences/[id]/edit", label: "Editar", parent: "recurrenceProfile" },
  recurrenceAdjustAmount: { pattern: "/recurrences/[id]/adjust-amount", label: "Ajustar valor", parent: "recurrenceProfile" },
  recurrenceAdjustDeadlines: { pattern: "/recurrences/[id]/adjust-deadlines", label: "Ajustar prazos", parent: "recurrenceProfile" },

  installments: { pattern: "/installments", label: "Parcelamentos" },
  installmentCreate: { pattern: "/installments/create", label: "Novo parcelamento", parent: "installments" },
  installmentsArchived: { pattern: "/installments/archived", label: "Parcelamentos arquivados", parent: "installments" },
  installmentProfile: { pattern: "/installments/[id]", label: "", parent: "installments" },
  installmentPanel: { pattern: "/installments/[id]/panel", label: "Parcelamentos" },
  installmentPanelEdit: { pattern: "/installments/[id]/panel/edit", label: "Parcelamentos" },
  installmentPanelChangeCategory: { pattern: "/installments/[id]/panel/change-category", label: "Parcelamentos" },
  installmentPanelAdjustValues: { pattern: "/installments/[id]/panel/adjust-values", label: "Parcelamentos" },
  installmentPanelAdjustDeadlines: { pattern: "/installments/[id]/panel/adjust-deadlines", label: "Parcelamentos" },
  installmentPanelChangeCard: { pattern: "/installments/[id]/panel/change-card", label: "Parcelamentos" },
  installmentEdit: { pattern: "/installments/[id]/edit", label: "Editar", parent: "installments" },
  installmentChangeCategory: { pattern: "/installments/[id]/change-category", label: "Trocar categoria", parent: "installments" },
  installmentAdjustValues: { pattern: "/installments/[id]/adjust-values", label: "Ajustar valores e parcelas", parent: "installments" },
  installmentAdjustDeadlines: { pattern: "/installments/[id]/adjust-deadlines", label: "Ajustar prazos", parent: "installments" },
  installmentChangeCard: { pattern: "/installments/[id]/change-card", label: "Trocar cartão", parent: "installments" },

  operations: { pattern: "/operations", label: "Operações" },
  operationNew: { pattern: "/operations/new", label: "Nova Operação", parent: "operations" },
})
