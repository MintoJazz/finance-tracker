import { describe, expect, it } from "vitest";
import { buildOneTimeDesktopSteps, buildOneTimeMobileSteps, SETTLED_HINT, type OneTimeStepsInput } from "./steps";

const VALUES = { description: "Conserto", hasAmount: true, amount: 85000, dueDate: "2027-01-15", hasCategory: true, categoryId: 8, subcategoryId: 9, newCategory: null, newSubcategory: null, hasPaymentMethod: true, accountId: 10 };
const input = (patch: Partial<OneTimeStepsInput> = {}): OneTimeStepsInput => ({ title: "Editar conta a pagar", options: { accounts: [], categories: [], subcategories: [] }, paid: 0, isSettled: false, canDropAmount: true, ...patch });
const tokens = async () => ({ success: true as const, data: [] as string[] });
type Build = typeof buildOneTimeDesktopSteps;
const active = (build: Build, patch?: Partial<OneTimeStepsInput>, values: object = VALUES) => build(input(patch), tokens as never).filter((step) => step.when?.(values) ?? true);

describe("passos da edição do pontual", () => {
    it("no computador, uma janela só; a cor e o ícone do que se cria, só quando pedidos", () => {
        expect(active(buildOneTimeDesktopSteps).map(({ id }) => id)).toEqual(["main"]);
        expect(active(buildOneTimeDesktopSteps, {}, { ...VALUES, newSubcategory: { name: "Mecânico" } }).map(({ id }) => id)).toEqual(["main"]);
        expect(active(buildOneTimeDesktopSteps, {}, { ...VALUES, hasAppearance: true, newSubcategory: { name: "Mecânico" } }).map(({ id }) => id)).toEqual(["main", "newSubcategory"]);
    });

    it("no celular, um assunto por tela, na ordem da criação", () => {
        expect(active(buildOneTimeMobileSteps).map(({ id }) => id)).toEqual(["description", "date", "category", "subcategory", "account", "amount"]);
    });

    it("com as opções desligadas, a categoria e o meio de pagamento não viram etapa nem são exigidos", () => {
        const values = { ...VALUES, hasCategory: false, hasPaymentMethod: false, accountId: null, subcategoryId: null, newSubcategory: { name: "Mecânico" } };
        expect(active(buildOneTimeMobileSteps, {}, values).map(({ id }) => id)).toEqual(["description", "date", "amount"]);
        const [main, ...others] = active(buildOneTimeDesktopSteps, {}, values);
        expect(others).toEqual([]);
        expect(main.schema?.safeParse(values).success).toBe(true);
    });

    it("sem valor: não vira etapa nem é exigido; com a conta lançada, a opção não aparece", () => {
        const values = { ...VALUES, hasAmount: false, amount: 0 };
        expect(active(buildOneTimeMobileSteps, {}, values).map(({ id }) => id)).not.toContain("amount");
        const [main] = active(buildOneTimeDesktopSteps, {}, values);
        expect(main.schema?.safeParse(values).success).toBe(true);
        expect(main.schema?.safeParse({ ...values, hasAmount: true }).error?.issues).toMatchObject([{ path: ["amount"], message: expect.stringMatching(/desligue a opção/) }]);
        expect(main.fields).not.toEqual(active(buildOneTimeDesktopSteps, { canDropAmount: false }, values)[0].fields);
    });

    it("quitado: só descrição e categoria, com o aviso", () => {
        const [main] = active(buildOneTimeDesktopSteps, { isSettled: true });
        expect(main.description).toBe(SETTLED_HINT);
        expect(main.fields).toHaveLength(3);
        const mobile = active(buildOneTimeMobileSteps, { isSettled: true });
        expect(mobile.map(({ id }) => id)).toEqual(["description", "category", "subcategory"]);
        expect(mobile[0].fields).toMatchObject([{ description: SETTLED_HINT }]);
    });

    it("o valor não desce do que já foi pago, e o que foi ligado é exigido", () => {
        const [main] = active(buildOneTimeDesktopSteps, { paid: 5000 });
        expect(main.schema?.safeParse(VALUES).success).toBe(true);
        expect(main.schema?.safeParse({ ...VALUES, amount: 4999 }).error?.issues).toMatchObject([{ path: ["amount"], message: expect.stringMatching(/já foi pago/) }]);
        expect(main.schema?.safeParse({ ...VALUES, dueDate: "" }).success).toBe(false);
        expect(main.schema?.safeParse({ ...VALUES, subcategoryId: null }).success).toBe(false);
        expect(main.schema?.safeParse({ ...VALUES, accountId: null }).error?.issues).toMatchObject([{ path: ["accountId"], message: expect.stringMatching(/desligue a opção/) }]);
    });
});
