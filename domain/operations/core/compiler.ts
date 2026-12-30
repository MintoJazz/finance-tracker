import type { EntityRef, OperationPlan, PlanNode } from "../models/operation-plan";
import { activeRules, replacedParts } from "./base-parts";
import type { AnyIntentRule } from "./intents";
import type { DraftShape, PlanContext } from "./intents/intent.types";
import { CLASSIFICATION_NODE_ID, computePointers, ENTRY_NODE_ID } from "./pointers";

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
 * Rascunho válido → plano. A base emite a classificação e o lançamento, menos o que uma
 * intenção ativa substitui; cada intenção ativa, em ordem de chave, acrescenta nós ou muda o que a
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
    if (!replaced.has("entry") && (replaced.has("classification") || replaced.has("account"))) {
        throw new Error("Uma intenção substitui a classificação ou a conta sem substituir o lançamento que as usa.");
    }

    pointers.counterpart = null;
    if (!replaced.has("classification")) {
        pointers.counterpart = addNode({
            id: CLASSIFICATION_NODE_ID,
            action: "RESOLVE_CLASSIFICATION",
            input: { categoryId: draft.categoryId ?? null, newCategory: draft.newCategory ?? null, subcategoryId: draft.subcategoryId ?? null, newSubcategory: draft.newSubcategory ?? null },
            refs: {},
        });
    }

    if (!replaced.has("entry")) {
        pointers.mainEntry = addNode({
            id: ENTRY_NODE_ID,
            action: "CREATE_DIRECT_ENTRY",
            input: {
                nature: draft.nature,
                accountKind: draft.base.accountKind,
                amount: draft.base.amount,
                description: draft.base.description,
                dueDate: draft.base.dueDate,
                competenceDate: null,
                competenceCycleOfAccount: false,
            },
            refs: { account: pointers.account!, counterpart: pointers.counterpart! },
        });
    }

    const ctx: PlanContext = {
        draft,
        pointers,
        addNode,
        updateInput: (nodeId, patch) => {
            const node = nodes.get(nodeId);
            if (!node) throw new Error(`Nó inexistente no plano da operação: "${nodeId}".`);
            nodes.set(nodeId, { ...node, input: { ...node.input, ...patch } });
        },
    };

    for (const rule of activeRules(draft, rules)) rule.plan?.(ctx, draft.intents[rule.key]);

    return { nodes: sortNodes([...nodes.values()]), pointers };
}
