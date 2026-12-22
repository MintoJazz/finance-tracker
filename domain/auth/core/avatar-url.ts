export type AvatarSource = "none" | "url" | "key";

/**
 * O avatar guardado pode já ser uma URL (`http(s)://` ou caminho `/`) ou uma chave do storage que
 * precisa virar URL assinada antes de ser exibida.
 */
export function resolveAvatarSource(avatarUrl: string | null | undefined): AvatarSource {
  if (!avatarUrl) return "none";
  const isUrl = avatarUrl.startsWith("http://") || avatarUrl.startsWith("https://") || avatarUrl.startsWith("/");
  return isUrl ? "url" : "key";
}
