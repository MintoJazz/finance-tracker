import type { Result } from "@/types/result.types";

/** Toast a exibir depois de uma ação que devolve `Result` (`DIR-FE-011`, `DIR-UX-006`). */
export interface ResultFeedback {
  type: "success" | "error";
  title: string;
  description?: string;
  priority?: "high";
}

export interface ResultFeedbackMessages {
  successTitle: string;
  successDescription?: string;
  /** Título do toast quando a ação devolve `!result.success`; a descrição é `result.error`. */
  errorTitle: string;
}

export interface ResultOutcome<T> {
  /** `true` só quando a ação devolveu `success`. */
  ok: boolean;
  data?: T;
  feedback: ResultFeedback;
}

export const UNEXPECTED_ERROR_TITLE = "Erro inesperado";
export const UNEXPECTED_ERROR_DESCRIPTION = "Não foi possível concluir a operação. Tente novamente.";

/**
 * Executa uma ação que devolve `Result` e decide o toast, sem converter falha em exceção:
 * - sucesso → toast de sucesso;
 * - `!result.success` → toast de erro com `result.error`, `priority: "high"`;
 * - exceção (rede/runtime) → `log` + toast genérico, sem vazar `error.message`.
 */
export async function runWithFeedback<T>(
  action: () => Promise<Result<T>>,
  messages: ResultFeedbackMessages,
  log: (message: string, error: unknown) => void = console.error,
): Promise<ResultOutcome<T>> {
  try {
    const result = await action();
    if (result.success) {
      return {
        ok: true,
        data: result.data,
        feedback: {
          type: "success",
          title: messages.successTitle,
          ...(messages.successDescription ? { description: messages.successDescription } : {}),
        },
      };
    }
    return {
      ok: false,
      feedback: { type: "error", title: messages.errorTitle, description: result.error, priority: "high" },
    };
  } catch (error) {
    log("[runWithFeedback] Erro inesperado:", error);
    return {
      ok: false,
      feedback: {
        type: "error",
        title: UNEXPECTED_ERROR_TITLE,
        description: UNEXPECTED_ERROR_DESCRIPTION,
        priority: "high",
      },
    };
  }
}
