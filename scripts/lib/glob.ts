/**
 * Glob mínimo para os scripts de verificação, sem dependência externa.
 * Suporta `**` (qualquer profundidade), `*` (dentro de um segmento), `?` e `{a,b}`.
 * Demais caracteres são literais, inclusive `(`, `)`, `[` e `]` das rotas do Next.js.
 */
import { readdirSync } from "node:fs";
import path from "node:path";

const IGNORED_DIRS = new Set(["node_modules", ".next", ".git", "generated"]);

function expandBraces(pattern: string): string[] {
  const match = /\{([^{}]*)\}/.exec(pattern);
  if (!match) return [pattern];
  const [whole, body] = match;
  const head = pattern.slice(0, match.index);
  const tail = pattern.slice(match.index + whole.length);
  return body.split(",").flatMap((option) => expandBraces(head + option + tail));
}

function toRegExp(pattern: string): RegExp {
  let re = "";
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch === "*") {
      if (pattern[i + 1] === "*") {
        // `**/` casa zero ou mais diretórios; `**` no fim casa qualquer resto.
        if (pattern[i + 2] === "/") {
          re += "(?:.*/)?";
          i += 2;
        } else {
          re += ".*";
          i += 1;
        }
      } else {
        re += "[^/]*";
      }
    } else if (ch === "?") {
      re += "[^/]";
    } else {
      re += ch.replace(/[.+^${}()|[\]\\]/g, "\\$&");
    }
  }
  return new RegExp(`^${re}$`);
}

/** Verdadeiro se o caminho relativo (com `/`) casa com o padrão. */
export function matchesGlob(filePath: string, pattern: string): boolean {
  return expandBraces(pattern).some((p) => toRegExp(p).test(filePath));
}

/** Lista recursivamente os arquivos sob `root`, como caminhos relativos com `/`. */
export function listFiles(root: string, dir = ""): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const rel = dir ? `${dir}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name)) files.push(...listFiles(root, rel));
    } else if (entry.isFile()) {
      files.push(rel);
    }
  }
  return files;
}
