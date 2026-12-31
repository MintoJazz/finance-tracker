import {
  ArrowRightIcon,
  BadgeCheckIcon,
  BellIcon,
  CalendarClock,
  CreditCard,
  FolderIcon,
  Handshake,
  Landmark,
  Layers,
  LogOutIcon,
  PlusIcon,
  Repeat,
  Trash2Icon,
  Wallet,
} from "lucide-react"
import type {
  NavCollapsibleItem,
  NavOptionItem,
  SidebarAction,
  SidebarUserProfile,
  SwitcherOption,
} from "./types"

export const sidebarConfig = {
  switcher: {
    label: "Espaços",
    options: [] as SwitcherOption[],
    footerAction: {
      id: "new-space",
      label: "Novo Espaço",
      icon: PlusIcon,
    } satisfies SidebarAction,
  },

  navMain: {
    label: "Navegação",
    items: [
      { title: "Planner", url: "/planner", icon: CalendarClock },
      {
        title: "Acordos",
        icon: Handshake,
        defaultOpen: true,
        items: [
          { title: "Recorrências", url: "/recurrences", icon: Repeat },
          { title: "Parcelamentos", url: "/installments", icon: Layers },
          // { title: "Compromissos", url: "#" }
        ],
      },
      {
        title: "Contas",
        icon: Landmark,
        defaultOpen: true,
        items: [
          { title: "Carteiras", url: "/wallets", icon: Wallet },
          { title: "Cartões", url: "/cards", icon: CreditCard },
          // { title: "Reservas", url: "#" },
        ],
      },
    ] satisfies NavCollapsibleItem[],
  },

  projects: {
    label: "Solicitações Recentes",
    items: [
      // {
      //   title: "Design Engineering",
      //   url: "#",
      //   icon: FrameIcon,
      // },
      // {
      //   title: "Sales & Marketing",
      //   url: "#",
      //   icon: PieChartIcon,
      // },
      // {
      //   title: "Travel",
      //   url: "#",
      //   icon: MapIcon,
      // },
    ] satisfies NavOptionItem[],
    itemActions: [
      {
        id: "view",
        label: "View Project",
        icon: FolderIcon,
      },
      {
        id: "share",
        label: "Share Project",
        icon: ArrowRightIcon,
      },
      {
        id: "delete",
        label: "Delete Project",
        icon: Trash2Icon,
        variant: "destructive",
        separatorBefore: true,
      },
    ] satisfies SidebarAction[],
    moreAction: {
      label: "More",
    },
  },

  navSecondary: {
    items: [] satisfies NavOptionItem[],
  },
  user: {
    profile: {
      name: "shadcn",
      subtitle: "m@example.com",
      avatar: "/avatars/shadcn.jpg",
    } satisfies SidebarUserProfile,
    actionGroups: [
      [
        {
          id: "account",
          label: "Account",
          icon: BadgeCheckIcon,
        },
        {
          id: "notifications",
          label: "Notifications",
          icon: BellIcon,
        },
      ],
      [
        {
          id: "logout",
          label: "Log out",
          icon: LogOutIcon,
        },
      ],
    ] satisfies SidebarAction[][],
  },
}