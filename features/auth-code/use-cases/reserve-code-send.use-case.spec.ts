import { describe, expect, it } from "vitest";
import { makeReserveCodeSend } from "./reserve-code-send.use-case";

const now = () => new Date("2027-01-02T12:00:00Z");
const source = { email: "ana@teste.com", ip: "10.0.0.1" };

describe("reserveCodeSend", () => {
    it("libera dentro do limite e apaga o que venceu há mais de uma hora", async () => {
        const purged: Date[] = [];
        const reserve = makeReserveCodeSend({
            registerAttempts: async () => null,
            purgeExpired: async (before) => void purged.push(before),
            now,
        });

        expect(await reserve(source)).toEqual({ success: true, data: undefined });
        expect(purged).toEqual([new Date("2027-01-02T11:00:00Z")]);
    });

    it("acima do limite, diz quanto falta", async () => {
        const reserve = makeReserveCodeSend({ registerAttempts: async () => 42, purgeExpired: async () => {}, now });

        expect(await reserve(source)).toEqual({
            success: false,
            error: "Muitos pedidos de código para este e-mail. Tente de novo em 42 s.",
        });
    });
});
