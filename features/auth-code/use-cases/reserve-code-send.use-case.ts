import { codeSendRules } from "@/domain/auth/core/attempt-rules";
import { purgeBefore } from "@/domain/auth/core/code-policy";
import { formatWait } from "@/domain/auth/core/wait-time";
import type { AttemptRule, AttemptSource } from "@/domain/auth/models/attempt.schema";
import { runSafely } from "@/lib/server/run-safely";
import { failure, success, type Result } from "@/types/result.types";

export type ReserveCodeSendDeps = {
    registerAttempts: (rules: AttemptRule[], now: Date) => Promise<number | null>;
    purgeExpired: (before: Date) => Promise<void>;
    now?: () => Date;
};

/**
 * Conta um envio de código e recusa quando passa do limite. Roda antes de olhar se o e-mail tem conta,
 * para a recusa não revelar isso. Aproveita para apagar pedidos e contadores vencidos.
 */
export function makeReserveCodeSend({ registerAttempts, purgeExpired, now = () => new Date() }: ReserveCodeSendDeps) {
    return (source: AttemptSource): Promise<Result<void>> =>
        runSafely("ReserveCodeSend", async () => {
            const at = now();
            await purgeExpired(purgeBefore(at));

            const wait = await registerAttempts(codeSendRules(source), at);
            return wait === null
                ? success(undefined)
                : failure(`Muitos pedidos de código para este e-mail. Tente de novo em ${formatWait(wait)}.`);
        });
}
