"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import * as React from "react";
import { useForm, type DefaultValues, type FieldValues, type Resolver } from "react-hook-form";
import { DataForm } from "@/components/form";
import { SideDrawer } from "@/components/side-drawer";
import { Button } from "@/components/ui/button";
import type { FormField } from "@/types/form.types";
import { effectiveFromFields } from "../../components/effective-from-field";
import type { AdjustFormProps } from "./types";

/** Ajuste no drawer lateral do desktop: campos e vigência num formulário só. */
export function AdjustFormSideDrawer<TForm extends FieldValues>({
  isOpen,
  title,
  description,
  schema,
  fields,
  initialData,
  submitText = "Salvar",
  onSubmit,
  onClose,
  onOpenChangeComplete,
}: AdjustFormProps<TForm>) {
  const formId = React.useId();
  const form = useForm<TForm>({
    resolver: zodResolver(schema) as unknown as Resolver<TForm>,
    defaultValues: initialData as DefaultValues<TForm>,
  });
  const { isDirty, isSubmitting } = form.formState;
  const allFields = React.useMemo(() => [...fields, ...effectiveFromFields] as FormField<TForm>[], [fields]);

  return (
    <SideDrawer
      isOpen={isOpen}
      onClose={onClose}
      onOpenChangeComplete={onOpenChangeComplete}
      title={title}
      description={description}
      hasUnsavedChanges={isDirty}
    >
      <DataForm
        id={formId}
        form={form}
        fields={allFields}
        onSubmit={onSubmit}
        footer={
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancelar
            </Button>
            <Button type="submit" form={formId} disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="animate-spin" data-icon="inline-start" />}
              {submitText}
            </Button>
          </div>
        }
      />
    </SideDrawer>
  );
}
