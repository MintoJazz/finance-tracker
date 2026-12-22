"use client"

import * as React from "react"
import { toast } from "@/components/ui/toast"
import { UPLOAD_POLICIES } from "@/domain/storage/core/upload-policies"
import { AvatarDropzone } from "@/features/signup/components/avatar-dropzone"
import { AvatarFileInfo } from "@/features/signup/components/avatar-file-info"
import { AvatarStepActions } from "@/features/signup/components/avatar-step-actions"
import { AvatarStepHeader } from "@/features/signup/components/avatar-step-header"
import type { AvatarSlice } from "./types"

const AVATAR_POLICY = UPLOAD_POLICIES.AVATAR

/** Etapa de foto do cadastro: guarda o arquivo escolhido, a pré-visualização e o arrasto. */
export function AvatarStep({ avatar }: { avatar: AvatarSlice }) {
  const [file, setFile] = React.useState<File | undefined>(undefined)
  const [isDragging, setIsDragging] = React.useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)

  // A URL de pré-visualização vive enquanto o arquivo existir.
  const previewUrl = React.useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  React.useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const validateAndSetFile = (selected: File) => {
    if (!AVATAR_POLICY.allowedMimeTypes.includes(selected.type)) {
      toast.add({
        type: "error",
        title: "Formato inválido",
        description: "Envie uma imagem em formato PNG, JPG ou WebP.",
        priority: "high",
      })
      return
    }
    if (selected.size > AVATAR_POLICY.maxSize) {
      toast.add({
        type: "error",
        title: "Arquivo muito grande",
        description: "A imagem deve ter no máximo 5MB.",
        priority: "high",
      })
      return
    }
    setFile(selected)
  }

  const clearInput = () => {
    if (inputRef.current) inputRef.current.value = ""
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0]
    if (selected) validateAndSetFile(selected)
    clearInput()
  }

  const handleRemove = () => {
    setFile(undefined)
    clearInput()
  }

  const stopDrag = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDragOver = (e: React.DragEvent<HTMLElement>) => {
    stopDrag(e)
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent<HTMLElement>) => {
    stopDrag(e)
    setIsDragging(false)
  }

  const handleDrop = (e: React.DragEvent<HTMLElement>) => {
    stopDrag(e)
    setIsDragging(false)
    const dropped = e.dataTransfer?.files?.[0]
    if (dropped) validateAndSetFile(dropped)
  }

  const openPicker = () => {
    if (!avatar.isSaving) inputRef.current?.click()
  }

  return (
    <div className="w-full flex flex-col items-center gap-6 animate-in fade-in-50 duration-300">
      <input
        ref={inputRef}
        type="file"
        accept={AVATAR_POLICY.allowedMimeTypes.join(",")}
        onChange={handleFileChange}
        disabled={avatar.isSaving}
        className="hidden sr-only"
        tabIndex={-1}
      />

      <AvatarStepHeader />

      <div className="flex flex-col items-center gap-4 py-2">
        <AvatarDropzone
          previewUrl={previewUrl}
          isDragging={isDragging}
          isLoading={avatar.isSaving}
          onClick={openPicker}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        />
        <AvatarFileInfo
          fileName={file?.name ?? null}
          disabled={avatar.isSaving}
          onChange={() => inputRef.current?.click()}
          onRemove={handleRemove}
        />
      </div>

      <AvatarStepActions
        canSave={Boolean(file)}
        isLoading={avatar.isSaving}
        onSave={() => file && avatar.onSave(file)}
        onSkip={avatar.onSkip}
      />
    </div>
  )
}
