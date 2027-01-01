import type { EntityRef, OperationPlan, PlanNode } from "../models/operation-plan";
import { activeRules, replacedParts } from "./base-parts";
import { baseOf } from "./bases";
import type { AnyIntentRule } from "./intents";
import type { DraftShape, PlanContext } from "./intents/intent.types";
import { computePointers } from "./pointers";

function dependenciesOf(node: PlanNode): string[] {
    return Object.values(node.refs).flatMap((ref) => (ref.kind === "node" && ref.nodeId !== node.id ? [ref.nodeId] : []));
}

/** Ordem de execução: quem produz vem antes de quem consome; empate pela ordem em que os nós nasceram. */
export function sortNodes(nodes: readonly PlanNode[]): PlanNode[] {
    const byId = new Map(nodes.map((node) => [node.id, node]));
    const sorted: PlanNode[] = [];
    const state = new Map<string, "visiting" | "done">();

    const visit = (node: PlanNode) => {
        if (state.get(node.id) === "done") return;
        if (state.get(node.id) === "visiting") throw new Error(`Dependência circular no plano da operação (nó "${node.id}").`);
        state.set(node.id, "visiting");
        for (const depId of dependenciesOf(node)) {
            const dep = byId.get(depId);
            if (!dep) throw new Error(`O nó "${node.id}" usa o nó inexistente "${depId}".`);
            visit(dep);
        }
        state.set(node.id, "done");
        sorted.push(node);
    };

    nodes.forEach(visit);
    return sorted;
}

/**
 * Rascunho válido → plano. A base grava o que é dela, menos o que uma intenção
 * ativa substitui; cada intenção ativa, em ordem de chave, acrescenta nós ou muda o que a
 * base emitiu. Pura e determinística.
 */
export function compileOperation(draft: DraftShape, rules: readonly AnyIntentRule[]): OperationPlan {
    const nodes = new Map<string, PlanNode>();
    const pointers = computePointers(draft);

    const addNode = (node: PlanNode): EntityRef => {
        if (nodes.has(node.id)) throw new Error(`Nó duplicado no plano da operação: "${node.id}".`);
        nodes.set(node.id, node);
        return { kind: "node", nodeId: node.id };
    };

    const replaced = replacedParts(draft, rules);
    if (!replaced.has("entry") && (replaced.has("classification") || replaced.has("account") || replaced.has("amount"))) {
        throw new Error("Uma intenção substitui a classificação, a conta ou o valor sem substituir o lançamento que as usa.");
    }

    pointers.counterpart = null;

    const ctx: PlanContext = {
        draft,
        pointers,
        replaced,
        addNode,
        updateInput: (nodeId, patch) => {
            const node = nodes.get(nodeId);
            if (!node) throw new Error(`Nó inexistente no plano da operação: "${nodeId}".`);
            nodes.set(nodeId, { ...node, input: { ...node.input, ...patch } });
        },
    };

    baseOf(draft).plan(ctx, draft.kind?.slice);
    for (const rule of activeRules(draft, rules)) rule.plan?.(ctx, draft.intents[rule.key]);

    return { nodes: sortNodes([...nodes.values()]), pointers };
}
