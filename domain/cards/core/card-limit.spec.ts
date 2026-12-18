import { describe, expect, it } from "vitest";
import { cardBalance, limitUsage } from "./card-limit";

describe("cardBalance", () => {
    it("a dívida líquida é o usado", () => {
        expect(cardBalance(100000, -20000)).toEqual({ usedLimit: 20000, availableLimit: 80000 });
    });

    it("saldo a favor não vira limite extra", () => {
        expect(cardBalance(100000, 5000)).toEqual({ usedLimit: 0, availableLimit: 100000 });
    });

    it("estouro não deixa o disponível negativo", () => {
        expect(cardBalance(10000, -25000)).toEqual({ usedLimit: 25000, availableLimit: 0 });
    });
});

describe("limitUsage", () => {
    it("arredonda e marca uso alto a partir de 85%", () => {
        expect(limitUsage(1000, 844)).toEqual({ percentage: 84, isHighUsage: false });
        expect(limitUsage(1000, 850)).toEqual({ percentage: 85, isHighUsage: true });
    });

    it("limita a 100% e trata limite zero", () => {
        expect(limitUsage(100, 500).percentage).toBe(100);
        expect(limitUsage(0, 500)).toEqual({ percentage: 0, isHighUsage: false });
    });
});
