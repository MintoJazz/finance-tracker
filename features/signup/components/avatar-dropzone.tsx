import * as React from "react"
import { Camera, UploadCloud, User } from "lucide-react"
import { cn } from "@/lib/utils"

interface AvatarDropzoneProps {
  previewUrl: string | null
  isDragging: boolean
  isLoading: boolean
  onClick: () => void
  onDragOver: (e: React.DragEvent<HTMLElement>) => void
  onDragLeave: (e: React.DragEvent<HTMLElement>) => void
  onDrop: (e: React.DragEvent<HTMLElement>) => void
}

/** Círculo clicável e arrastável que mostra a pré-visualização da foto. */
export function AvatarDropzone({
  previewUrl,
  isDragging,
  isLoading,
  onClick,
  onDragOver,
  onDragLeave,
  onDrop,
}: AvatarDropzoneProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      aria-label={previewUrl ? "Alterar foto de perfil" : "Selecionar foto de perfil"}
      className={cn(
        "group relative size-32 sm:size-36 rounded-full cursor-pointer transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        "flex items-center justify-center overflow-hidden border-2 p-0",
        isDragging
          ? "border-primary bg-primary/10 scale-105"
          : previewUrl
            ? "border-primary/80 shadow-md ring-4 ring-primary/10"
            : "border-dashed border-muted-foreground/30 bg-muted/40 hover:border-primary/60 hover:bg-muted/70",
        isLoading && "cursor-not-allowed opacity-60"
      )}
    >
      {previewUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={previewUrl}
          alt="Pré-visualização do perfil"
          className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <div className="flex flex-col items-center gap-1.5 text-muted-foreground group-hover:text-primary transition-colors">
          <User className="size-12 stroke-[1.5]" />
        </div>
      )}

      {!isLoading && (
        <div
          className={cn(
            "absolute inset-0 flex flex-col items-center justify-center bg-black/45 text-white transition-opacity",
            previewUrl ? "opacity-0 group-hover:opacity-100" : "opacity-0"
          )}
        >
          <UploadCloud className="size-6 mb-1" />
          <span className="text-[11px] font-medium">Trocar foto</span>
        </div>
      )}

      {!previewUrl && !isLoading && (
        <div className="absolute bottom-1 right-1 flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md ring-2 ring-background">
          <Camera className="size-4" />
        </div>
      )}
    </button>
  )
}
