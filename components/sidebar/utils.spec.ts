import { describe, expect, it } from "vitest";
import { isCurrentPath } from "./utils";

describe("isCurrentPath", () => {
  it.each(["/items", "/items/7", "/items/7/edit", "/items/archived"])("%s marca /items", (pathname) => {
    expect(isCurrentPath(pathname, "/items")).toBe(true);
  });

  it.each(["/", "/other", "/items-archived", "/other/items"])("%s não marca /items", (pathname) => {
    expect(isCurrentPath(pathname, "/items")).toBe(false);
  });

  it.each([undefined, "", "#"])("link sem rota (%j) nunca é o atual", (url) => {
    expect(isCurrentPath("/items", url)).toBe(false);
  });
});
