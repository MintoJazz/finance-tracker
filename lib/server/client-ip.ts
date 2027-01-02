/**
 * Endereço de quem fez o pedido, para o limite de tentativas. Cada proxy acrescenta um item ao fim do
 * `X-Forwarded-For`; o começo da lista é escrito por quem pede e pode ser falso. Por isso só vale o
 * item posto pelo primeiro proxy nosso, contando `TRUSTED_PROXY_HOPS` a partir do fim.
 */
export function getClientIp(headers: Pick<Headers, "get">): string | null {
  const hops = Number(process.env.TRUSTED_PROXY_HOPS ?? 1);
  if (!Number.isInteger(hops) || hops < 1) return null;
  const chain = (headers.get("x-forwarded-for") ?? "").split(",").map((item) => item.trim());
  return chain.at(-hops) || null;
}
