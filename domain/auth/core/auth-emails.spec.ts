import { describe, expect, it } from "vitest";
import { codeEmail, existingAccountEmail } from "./auth-emails";

describe("e-mails de acesso", () => {
  it("leva o código no assunto e no texto, e diz para que serve", () => {
    expect(codeEmail("SIGNUP", "012345").subject).toContain("012345");
    expect(codeEmail("SIGNUP", "012345").text).toMatch(/criar sua conta[\s\S]*012345/);
    expect(codeEmail("PASSWORD_RESET", "012345").text).toMatch(/trocar sua senha[\s\S]*012345/);
  });

  it("o aviso de conta existente não leva código", () => {
    expect(existingAccountEmail().text).not.toMatch(/\d{6}/);
  });
});
