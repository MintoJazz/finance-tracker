import { describe, expect, it } from "vitest";
import { codeSendRules, loginAttemptKeys, loginAttemptRules, uploadAttemptRules } from "./attempt-rules";

const source = { email: "ana@teste.com", ip: "10.0.0.1" };

describe("limites de tentativas", () => {
  it("login: 5 por e-mail e endereço, antes dos limites mais amplos", () => {
    const [pair, ...others] = loginAttemptRules(source);

    expect(pair).toMatchObject({ limit: 5, windowSeconds: 900 });
    expect(others.every((rule) => rule.limit > pair.limit)).toBe(true);
  });

  it("outro endereço usa outro contador para o mesmo e-mail", () => {
    expect(loginAttemptRules(source)[0].key).not.toBe(loginAttemptRules({ ...source, ip: "10.0.0.2" })[0].key);
  });

  it("sem endereço confiável, não conta por endereço", () => {
    expect(loginAttemptRules({ ...source, ip: null })).toHaveLength(2);
    expect(codeSendRules({ ...source, ip: null })).toHaveLength(2);
  });

  it("zerar o login não libera o limite por endereço", () => {
    expect(loginAttemptKeys(source)).not.toContain("login:ip:10.0.0.1");
  });

  it("código: um por minuto e cinco por hora para o mesmo e-mail", () => {
    expect(codeSendRules(source).slice(0, 2)).toMatchObject([
      { limit: 1, windowSeconds: 60 },
      { limit: 5, windowSeconds: 3600 },
    ]);
  });

  it("envio de arquivo: 20 por hora, contados por pessoa", () => {
    expect(uploadAttemptRules(7)).toMatchObject([{ limit: 20, windowSeconds: 3600 }]);
    expect(uploadAttemptRules(7)[0].key).not.toBe(uploadAttemptRules(8)[0].key);
  });
});
