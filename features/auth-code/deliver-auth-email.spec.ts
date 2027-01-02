import { describe, expect, it } from "vitest";
import { makeDeliverAuthEmail } from "./deliver-auth-email";

function setup(sent = true) {
    const mails: Array<{ to: string; text: string }> = [];
    const deferred: Array<() => Promise<unknown>> = [];
    const deliver = makeDeliverAuthEmail({
        sendMail: async (mail) => {
            mails.push(mail);
            return sent;
        },
        runAfterResponse: (work) => void deferred.push(work),
    });
    return { deliver, mails, deferred };
}
const email = "ana@teste.com";

describe("deliverAuthEmail", () => {
    it("cadastro: envia o código e diz se o e-mail saiu", async () => {
        const { deliver, mails } = setup(false);

        expect(await deliver({ purpose: "SIGNUP", email, isDecoy: false }, "123456")).toBe(false);
        expect(mails[0]).toMatchObject({ to: email, text: expect.stringContaining("123456") });
    });

    it("cadastro com e-mail que já tem conta: avisa, sem código", async () => {
        const { deliver, mails } = setup();

        await deliver({ purpose: "SIGNUP", email, isDecoy: true }, "123456");

        expect(mails[0].text).toContain("já tem uma");
        expect(mails[0].text).not.toContain("123456");
    });

    it("troca de senha: só envia depois da resposta", async () => {
        const { deliver, mails, deferred } = setup();

        expect(await deliver({ purpose: "PASSWORD_RESET", email, isDecoy: false }, "123456")).toBe(true);
        expect(mails).toEqual([]);
        await deferred[0]();
        expect(mails[0].text).toContain("123456");
    });

    it("troca de senha sem conta: responde igual e não envia nada", async () => {
        const { deliver, mails, deferred } = setup();

        expect(await deliver({ purpose: "PASSWORD_RESET", email, isDecoy: true }, "123456")).toBe(true);
        expect([...mails, ...deferred]).toEqual([]);
    });
});
