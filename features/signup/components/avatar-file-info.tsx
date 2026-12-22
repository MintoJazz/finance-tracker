import { X } from "lucide-react"
import { Button } from "@/components/ui/button"

interface AvatarFileInfoProps {
  fileName: string | null
  disabled: boolean
  onChange: () => void
  onRemove: () => void
}

/** Com arquivo: nome e Trocar/Remover. Sem arquivo: a instrução de uso. */
export function AvatarFileInfo({ fileName, disabled, onChange, onRemove }: AvatarFileInfoProps) {
  if (!fileName) {
    return (
      <div className="text-center space-y-0.5">
        <p className="text-xs font-medium text-foreground">Clique ou arraste uma foto aqui</p>
        <p className="text-[11px] text-muted-foreground">PNG, JPG ou WebP até 5MB</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-1.5">
      <p className="text-xs font-medium text-foreground max-w-50 truncate">{fileName}</p>
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onChange} disabled={disabled} className="h-7 text-xs px-2.5">
          Trocar
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onRemove}
          disabled={disabled}
          className="h-7 text-xs px-2 text-muted-foreground hover:text-destructive gap-1"
        >
          <X className="size-3.5" />
          Remover
        </Button>
      </div>
    </div>
  )
}
