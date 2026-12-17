"use client";

import { Loader2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { CONFIRM_MEDIA_TONE_CLASSES, type ConfirmDialogProps } from "./types";

export function ConfirmDialogDesktop({
  copy,
  isOpen,
  entityName,
  isSubmitting,
  onConfirm,
  onClose,
  onOpenChangeComplete,
}: ConfirmDialogProps) {
  const Icon = copy.icon;
  return (
    <AlertDialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      onOpenChangeComplete={onOpenChangeComplete}
    >
      <AlertDialogContent size="default">
        <AlertDialogHeader>
          <AlertDialogMedia className={CONFIRM_MEDIA_TONE_CLASSES[copy.tone]}>
            <Icon className="size-5" />
          </AlertDialogMedia>
          <AlertDialogTitle>{copy.title}</AlertDialogTitle>
          <AlertDialogDescription>
            {copy.descriptionBefore}
            <strong className="font-medium text-foreground">{entityName}</strong>
            {copy.descriptionAfter}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isSubmitting} onClick={onClose}>
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            variant={copy.tone === "destructive" ? "destructive" : "default"}
            disabled={isSubmitting}
            onClick={onConfirm}
          >
            {isSubmitting && <Loader2 className="animate-spin" data-icon="inline-start" />}
            {isSubmitting ? copy.submittingLabel : copy.confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
