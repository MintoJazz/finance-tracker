import type { AttemptRule, AttemptSource } from "../models/attempt.schema";

const MINUTE = 60;
const HOUR = 60 * MINUTE;

export const CODE_RESEND_SECONDS = MINUTE;

const loginPairKey = ({ email, ip }: AttemptSource) => `login:pair:${email}:${ip ?? "-"}`;
const loginEmailKey = (email: string) => `login:email:${email}`;
const codeCooldownKey = (email: string) => `code:cooldown:${email}`;

/**
 * Limites do login, do mais específico ao mais amplo. O de 5 conta o par e-mail + endereço: quem erra
 * de outro lugar não tranca o dono da conta. O do e-mail segura o ataque espalhado por muitos endereços.
 */
export function loginAttemptRules(source: AttemptSource): AttemptRule[] {
  return [
    { key: loginPairKey(source), limit: 5, windowSeconds: 15 * MINUTE },
    { key: loginEmailKey(source.email), limit: 50, windowSeconds: 15 * MINUTE },
    ...(source.ip ? [{ key: `login:ip:${source.ip}`, limit: 50, windowSeconds: 15 * MINUTE }] : []),
  ];
}

/** Contadores zerados quando a pessoa entra ou troca a senha. */
export const loginAttemptKeys = (source: AttemptSource): string[] => [loginPairKey(source), loginEmailKey(source.email)];

/** Limites de envio de código: protegem a caixa de entrada da pessoa e a cota do serviço de e-mail. */
export function codeSendRules(source: AttemptSource): AttemptRule[] {
  return [
    { key: codeCooldownKey(source.email), limit: 1, windowSeconds: CODE_RESEND_SECONDS },
    { key: `code:email:${source.email}`, limit: 5, windowSeconds: HOUR },
    ...(source.ip ? [{ key: `code:ip:${source.ip}`, limit: 20, windowSeconds: HOUR }] : []),
  ];
}

/** Envios de arquivo por pessoa: folga para trocar de foto várias vezes, sem deixar encher o storage. */
export const uploadAttemptRules = (partyId: number): AttemptRule[] => [
  { key: `upload:party:${partyId}`, limit: 20, windowSeconds: HOUR },
];

/** Liberado quando o envio falha, para a pessoa tentar de novo sem esperar. */
export const codeCooldownKeys = (email: string): string[] => [codeCooldownKey(email)];
