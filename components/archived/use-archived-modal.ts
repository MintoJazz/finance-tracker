"use client";

import type { ReactNode } from "react";

export interface ArchivedModalProps {
  title: string;
  description?: string;
  /** Tela de fundo, para onde o drawer do desktop fecha. */
  closeTo?: string;
  children: ReactNode;
}

/** Sem estado próprio: as duas versões recebem o conteúdo pronto. */
export const useArchivedModal = (props: ArchivedModalProps) => props;
