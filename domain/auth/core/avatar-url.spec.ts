import { describe, expect, it } from "vitest";
import { resolveAvatarSource } from "./avatar-url";

describe("resolveAvatarSource", () => {
  it("sem valor, não há avatar", () => {
    expect(resolveAvatarSource(null)).toBe("none");
    expect(resolveAvatarSource(undefined)).toBe("none");
    expect(resolveAvatarSource("")).toBe("none");
  });

  it("URL completa e caminho já são exibíveis", () => {
    expect(resolveAvatarSource("https://example.com/a.png")).toBe("url");
    expect(resolveAvatarSource("http://example.com/a.png")).toBe("url");
    expect(resolveAvatarSource("/avatars/a.png")).toBe("url");
  });

  it("qualquer outro valor é chave do storage", () => {
    expect(resolveAvatarSource("avatars/1/a.png")).toBe("key");
  });
});
