import { describe, expect, it } from "vitest";
import { codeExpiresAt, isExpired, purgeBefore, wrongCodeMessage } from "./code-policy";

const now = new Date("2027-01-02T12:00:00Z");

describe("validade do código", () => {
  it("vale 10 minutos e vence no instante exato", () => {
    const expiresAt = codeExpiresAt(now);

    expect(expiresAt).toEqual(new Date("2027-01-02T12:10:00Z"));
    expect(isExpired({ expiresAt }, new Date("2027-01-02T12:09:59Z"))).toBe(false);
    expect(isExpired({ expiresAt }, expiresAt)).toBe(true);
  });

  it("só apaga pedidos vencidos há mais de uma hora", () => {
    expect(purgeBefore(now)).toEqual(new Date("2027-01-02T11:00:00Z"));
  });

  it("diz quantas tentativas restam e, na última, manda pedir outro", () => {
    expect(wrongCodeMessage(1)).toBe("Código incorreto. Restam 4 tentativas.");
    expect(wrongCodeMessage(4)).toBe("Código incorreto. Resta 1 tentativa.");
    expect(wrongCodeMessage(5)).toBe("Muitas tentativas com este código. Peça outro.");
  });
});
