import { DomainError } from "@/lib/domain-error";
import { Prisma } from "@/prisma/generated/prisma/client";

/**
 * Campos de uma violação de unicidade (`P2002`). Com o adapter do Prisma 7, `meta.target` não vem
 * preenchido: o campo violado só aparece no nome do índice (`Auth_email_key`, `Party_documentNumber_key`).
 */
function violatedFields(error: Prisma.PrismaClientKnownRequestError): string[] {
  const target = error.meta?.target;
  if (Array.isArray(target)) return target.map(String);
  if (typeof target === "string") return [target];

  const cause = (error.meta?.driverAdapterError as { cause?: { constraint?: { index?: string; fields?: string[] } } } | undefined)
    ?.cause;
  return [...(cause?.constraint?.fields ?? []), ...(cause?.constraint?.index ? [cause.constraint.index] : [])];
}

/** Traduz a violação de unicidade do cadastro em `DomainError`; qualquer outro erro segue como veio. */
export function rethrowSignupConflict(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    const fields = violatedFields(error);
    if (fields.some((field) => field.includes("email"))) throw new DomainError("E-mail já cadastrado");
    if (fields.some((field) => field.includes("documentNumber"))) throw new DomainError("CPF já cadastrado");
    throw new DomainError("Registro duplicado encontrado");
  }
  throw error;
}
