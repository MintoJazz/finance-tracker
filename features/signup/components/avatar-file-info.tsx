import { X } from "lucide-react"
import { Button } from "@/components/ui/button"

interface AvatarFileInfoProps {
  fileName: string | null
  disabled: boolean
  onChange: () => void
  onRemove: () => void
}

/** Com arquivo: nome e Trocar/Remover. Sem arquivo: os formatos aceitos. */
export function AvatarFileInfo({ fileName, disabled, onChange, onRemove }: AvatarFileInfoProps) {
  if (!fileName) {
    return (
      <p className="text-center text-sm text-muted-foreground">PNG, JPG ou WebP até 5 MB</p>
    )
  }

  return (
    <div className="flex flex-col items-center gap-1.5">
      <p className="max-w-50 text-sm font-medium truncate">{fileName}</p>
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onChange} disabled={disabled}>
          Trocar
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onRemove}
          disabled={disabled}
          className="text-muted-foreground hover:text-destructive"
        >
          <X className="size-3.5" />
          Remover
        </Button>
      </div>
    </div>
  )
}
