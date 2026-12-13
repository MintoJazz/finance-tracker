/**
 * Violação de regra de negócio (DIR-CORE-004). A mensagem é escrita para o usuário:
 * o helper de use case a devolve como `failure(err.message)`.
 */
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}
