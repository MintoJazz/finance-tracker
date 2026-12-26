import type { EntityRef, NodeAction, NodeOutput, OperationPlan, PlanNode, PlanResult } from "../models/operation-plan";

/** O que um handler recebe: o nó, o espaço onde grava e a leitura das entidades que ele referencia. */
export type NodeCall = { node: PlanNode; contextId: number; ref(name: string): number };
export type NodeHandler = (call: NodeCall) => Promise<NodeOutput>;
/** Um handler por tipo de nó, ligando o nó à porta de escrita do dono. */
export type NodeHandlers = Record<NodeAction, NodeHandler>;

export function resolveRef(ref: EntityRef | null | undefined, done: Readonly<Record<string, NodeOutput>>): number | null {
    if (!ref) return null;
    if (ref.kind === "existing") return ref.id;

    const output = done[ref.nodeId];
    if (!output) throw new Error(`O nó "${ref.nodeId}" ainda não foi executado.`);
    if (!ref.port) return output.id;

    const port = output.ports?.[ref.port];
    if (typeof port !== "number") throw new Error(`O nó "${ref.nodeId}" não produziu a saída "${ref.port}".`);
    return port;
}

/**
 * Executa o plano na ordem, chamando o handler do tipo de cada nó. Não grava nada por conta própria
 * (`DEC-031`): só os handlers escrevem. Roda dentro da transação de quem chama. O `core` não tem
 * palavra-chave de função assíncrona (`DIR-CORE-003`): o encadeamento é de promessas dos handlers injetados, sem I/O próprio.
 */
export function executePlan(plan: OperationPlan, handlers: NodeHandlers, defaultContextId: number): Promise<PlanResult> {
    const done: Record<string, NodeOutput> = {};

    const run = (node: PlanNode): Promise<void> => {
        const handler = handlers[node.action];
        if (!handler) return Promise.reject(new Error(`Nenhum handler registrado para o nó "${node.action}".`));

        const ref = (name: string): number => {
            const id = resolveRef(node.refs[name], done);
            if (id == null) throw new Error(`O nó "${node.id}" não tem a referência "${name}".`);
            return id;
        };
        return handler({ node, contextId: node.contextId ?? defaultContextId, ref }).then((output) => {
            done[node.id] = output;
        });
    };

    return plan.nodes
        .reduce<Promise<void>>((previous, node) => previous.then(() => run(node)), Promise.resolve())
        .then(() => ({ nodes: done, mainEntryId: resolveRef(plan.pointers.mainEntry, done), counterpartId: resolveRef(plan.pointers.counterpart, done) }));
}

/** Os espaços distintos que o plano toca: o acesso é conferido em cada um (propriedade 7). */
export function contextsOf(plan: OperationPlan, defaultContextId: number): number[] {
    return [...new Set(plan.nodes.map((node) => node.contextId ?? defaultContextId))];
}
