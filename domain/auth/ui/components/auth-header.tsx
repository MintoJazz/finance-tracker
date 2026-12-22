import Link from "next/link"
import { GalleryVerticalEnd } from "lucide-react"
import { FieldDescription } from "@/components/ui/field"

interface AuthHeaderProps {
  title: string
  prompt: string
  linkLabel: string
  linkHref: string
}

/** Logo, título e a frase com o link para a outra tela de acesso (login e cadastro). */
export function AuthHeader({ title, prompt, linkLabel, linkHref }: AuthHeaderProps) {
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <Link href="/" className="flex flex-col items-center gap-2 font-medium">
        <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <GalleryVerticalEnd className="size-5" />
        </div>
        <span className="sr-only">Finance Tracker</span>
      </Link>
      <h1 className="text-xl font-bold tracking-tight">{title}</h1>
      <FieldDescription className="text-center text-xs">
        {prompt}{" "}
        <Link href={linkHref} className="font-medium underline underline-offset-2 hover:text-foreground">
          {linkLabel}
        </Link>
      </FieldDescription>
    </div>
  )
}
