import { describe, expect, it } from "vitest";
import { EffectiveFromSchema } from "../models/effective-from.schema";
import { DEFAULT_EFFECTIVE_FROM } from "./effective-from.defaults";

describe("DEFAULT_EFFECTIVE_FROM", () => {
    it("já é uma escolha válida, sem pedir data", () => {
        expect(EffectiveFromSchema.safeParse(DEFAULT_EFFECTIVE_FROM).success).toBe(true);
    });
});
