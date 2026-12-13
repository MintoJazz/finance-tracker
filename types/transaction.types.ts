/**
 * Port de transação (DIR-APP-004): o use case declara em `TTx` as funções que precisam rodar
 * na transação e as recebe já ligadas a ela. Sem imports: nenhum tipo de ORM chega à aplicação.
 */
export type RunInTransaction<TTx> = <T>(work: (tx: TTx) => Promise<T>) => Promise<T>;
