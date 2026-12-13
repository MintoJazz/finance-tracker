/** Tipos e predicados usados pelas checagens do legado (`checks.ts`) e do código novo. */
import path from "node:path";

export interface SourceFile {
  /** Caminho relativo à raiz, com `/`. */
  path: string;
  content: string;
}

export interface CodeCheck {
  rule: string;
  id: string;
  description: string;
  /** Globs (relativos à raiz) dos arquivos inspecionados. */
  include: string[];
  /** Globs excluídos. */
  exclude?: string[];
  /** `true` quando o arquivo viola. */
  violates: (file: SourceFile, ctx: CheckContext) => boolean;
}

export interface CheckContext {
  /** Verdadeiro se o caminho relativo existe no conjunto de arquivos varrido. */
  exists: (relativePath: string) => boolean;
}

export const SPECS_AND_STORIES = ["**/*.spec.ts", "**/*.spec.tsx", "**/*.stories.tsx"];

export const has = (re: RegExp) => (file: SourceFile) => re.test(file.content);

/**
 * `failure(...)` cujo argumento (até 3 linhas) usa a mensagem de uma exceção capturada
 * (`error`/`err`/`e`/`ex`.message, sem ser propriedade de outro objeto), fora de um bloco que
 * testa `instanceof ...DomainError` nas linhas anteriores.
 */
export function hasRawErrorMessageFailure(file: SourceFile): boolean {
  const lines = file.content.split("\n");
  return lines.some((line, i) => {
    if (!/\bfailure\(/.test(line)) return false;
    const window = lines.slice(i, i + 4).join("\n");
    const argument = window.slice(window.indexOf("failure("));
    if (!/^[^;]*?(?<![.\w])(error|err|e|ex)\.message\b/.test(argument)) return false;
    const before = lines.slice(Math.max(0, i - 4), i + 1).join("\n");
    return !/instanceof\s+\w*DomainError/.test(before);
  });
}

/** Use case de escrita: tudo que não começa com `get-`/`list-`. */
export function isWriteUseCase(filePath: string): boolean {
  const base = path.posix.basename(filePath);
  return !/^(get|list)-/.test(base);
}
