"use client";

import type { ReactNode } from "react";

export interface ArchivedModalProps {
  title: string;
  description?: string;
  children: ReactNode;
}

/** Sem estado próprio: as duas versões recebem o conteúdo pronto. */
export const useArchivedModal = (props: ArchivedModalProps) => props;
