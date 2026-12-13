/**
 * Leitura dos imports de um arquivo para as checagens de fronteira.
 * `@/x` e caminhos relativos viram caminhos relativos à raiz; pacotes ficam como estão.
 */
import path from "node:path";

export interface ImportRef {
  target: string;
  /** `import type` / `export type`. */
  typeOnly: boolean;
}

const PATTERNS = [
  /^[ \t]*(?:import|export)[ \t]+(type[ \t]+)?[^;'"]*?\bfrom\s*["']([^"']+)["']/gm,
  /^[ \t]*import\s+()["']([^"']+)["']/gm,
  /\bimport\(\s*()["']([^"']+)["']/g,
];

export function resolveImport(fromFile: string, specifier: string): string {
  if (specifier.startsWith("@/")) return specifier.slice(2);
  if (specifier.startsWith(".")) return path.posix.join(path.posix.dirname(fromFile), specifier);
  return specifier;
}

export function importsOf(file: { path: string; content: string }): ImportRef[] {
  return PATTERNS.flatMap((pattern) =>
    [...file.content.matchAll(pattern)].map((match) => ({
      target: resolveImport(file.path, match[2]),
      typeOnly: Boolean(match[1]),
    })),
  );
}
