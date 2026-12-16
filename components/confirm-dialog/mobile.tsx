"use client";

import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { cn } from "@/lib/utils";
import { CONFIRM_MEDIA_TONE_CLASSES, type ConfirmDialogProps } from "./types";

export function ConfirmDialogMobile({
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
    <Drawer
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      onOpenChangeComplete={onOpenChangeComplete}
      showSwipeHandle
    >
      <DrawerContent>
        <DrawerHeader>
          <div
            className={cn(
              "mx-auto mb-2 flex size-12 items-center justify-center rounded-full",
              CONFIRM_MEDIA_TONE_CLASSES[copy.tone],
            )}
          >
            <Icon className="size-6" />
          </div>
          <DrawerTitle className="text-center">{copy.title}</DrawerTitle>
          <DrawerDescription className="text-center">
            {copy.descriptionBefore}
            <strong className="font-medium text-foreground">{entityName}</strong>
            {copy.descriptionAfter}
          </DrawerDescription>
        </DrawerHeader>
        <DrawerFooter className="pt-4">
          <Button
            variant={copy.tone === "destructive" ? "destructive" : "default"}
            disabled={isSubmitting}
            onClick={onConfirm}
            className="w-full"
          >
            {isSubmitting && <Loader2 className="animate-spin" data-icon="inline-start" />}
            {isSubmitting ? copy.submittingLabel : copy.confirmLabel}
          </Button>
          <Button variant="outline" disabled={isSubmitting} onClick={onClose} className="w-full">
            Cancelar
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
