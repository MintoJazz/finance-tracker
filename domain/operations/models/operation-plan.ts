/**
 * Plano de uma operação: um grafo de nós. Cada nó é uma escrita no domínio dono, ligada às
 * entidades que já existem ou que outro nó do plano cria.
 */

/** Tipos de nó. Um tipo novo é uma linha no registro de handlers da anfitriã. */
export const NODE_ACTIONS = ["RESOLVE_CLASSIFICATION", "CREATE_DIRECT_ENTRY", "PAY_CYCLE", "CREATE_ONE_TIME_AGREEMENT"] as const;
export type NodeAction = (typeof NODE_ACTIONS)[number];

export type EntityRef =
    | { kind: "existing"; id: number }
    /** A saída de outro nó; `port` escolhe uma das saídas quando o nó tem mais de uma. */
    | { kind: "node"; nodeId: string; port?: string };

export type PlanNode = {
    id: string;
    action: NodeAction;
    /** Espaço onde o nó grava. Sem ele, o espaço da operação. */
    contextId?: number;
    input: Record<string, unknown>;
    refs: Record<string, EntityRef>;
};

/** Ponteiros que as intenções leem e redirecionam. */
export type Pointers = {
    account: EntityRef | null;
    accountKind: "WALLET" | "CREDIT" | null;
    counterpart: EntityRef | null;
    mainEntry: EntityRef | null;
};

export type OperationPlan = {
    /** Em ordem de execução: quem produz vem antes de quem consome. */
    nodes: PlanNode[];
    pointers: Pointers;
};

export type NodeOutput = { id: number; ports?: Record<string, number> };

export type PlanResult = {
    nodes: Record<string, NodeOutput>;
    mainEntryId: number | null;
    counterpartId: number | null;
};
