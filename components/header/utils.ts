import { Crumb, RouteDefinition, RouteMap } from "./types"

/** Só checa em tempo de compilação que `parent` aponta para uma chave existente. */
export function defineRoutes<const T extends Record<string, RouteDefinition<Extract<keyof T, string>>>>(r: T) {
  return r
}

export function buildHref(pattern: string, params: Record<string, string | number> = {}) {
  return pattern.replace(/\[([^\]]+)\]/g, (_, name) => encodeURIComponent(String(params[name])))
}

export function matchRoute(
  routes: RouteMap,
  pathname: string,
): { key: string; params: Record<string, string> } | null {
  const normalized = pathname.endsWith("/") && pathname !== "/" ? pathname.slice(0, -1) : pathname;

  let bestMatch: { key: string; params: Record<string, string>; staticParts: number } | null = null;

  for (const [key, def] of Object.entries(routes)) {
    const pattern = def.pattern;
    const regexStr = "^" + pattern.replace(/\[([^\]]+)\]/g, "(?<$1>[^/]+)") + "$";
    const regex = new RegExp(regexStr);
    const match = normalized.match(regex);

    if (match) {
      const staticParts = pattern.split("/").filter(p => p && !p.startsWith("[")).length;
      if (!bestMatch || staticParts > bestMatch.staticParts) {
        bestMatch = { key, params: match.groups || {}, staticParts };
      }
    }
  }

  return bestMatch ? { key: bestMatch.key, params: bestMatch.params } : null;
}

export function buildTrail(routes: RouteMap, pathname: string, labels: Partial<Record<string, string>>): Crumb[] {
  const match = matchRoute(routes, pathname);
  if (!match) return [];

  const trail: Crumb[] = [];
  let currentKey: string | undefined = match.key;

  while (currentKey) {
    const def: RouteDefinition | undefined = routes[currentKey];
    if (!def) break;

    trail.unshift({
      key: currentKey,
      label: labels[currentKey] ?? def.label,
      href: buildHref(def.pattern, match.params),
      isCurrent: trail.length === 0,
    });

    currentKey = def.parent;
  }

  return trail;
}
