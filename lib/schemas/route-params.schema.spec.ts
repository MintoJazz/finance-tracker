import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import {
  DEFAULT_PAGE,
  DEFAULT_PAGE_SIZE,
  IdParamSchema,
  MAX_PAGE_SIZE,
  PaginationSearchParamsSchema,
} from "./route-params.schema";

describe("IdParamSchema", () => {
  it("aceita string de inteiro positivo e converte para number", () => {
    const result = IdParamSchema.safeParse({ id: "42" });
    assert.equal(result.success, true);
    if (result.success) {
      assert.deepEqual(result.data, { id: 42 });
    }
  });

  it("rejeita zero, negativos, zeros à esquerda, decimais, texto e ausência", () => {
    const invalidInputs = [
      { id: "0" },
      { id: "-1" },
      { id: "01" },
      { id: "1.5" },
      { id: "abc" },
      { id: "" },
      { id: " 42 " },
      { id: "999999999999999999999" },
      { id: 42 },
      {},
    ];

    for (const input of invalidInputs) {
      const result = IdParamSchema.safeParse(input);
      assert.equal(
        result.success,
        false,
        `Esperava falha para ${JSON.stringify(input)}`,
      );
    }
  });

  it("é reutilizável com .extend()", () => {
    const ExtendedSchema = IdParamSchema.extend({
      slug: z.string().min(1),
    });

    const result = ExtendedSchema.safeParse({ id: "7", slug: "mensal" });
    assert.equal(result.success, true);
    if (result.success) {
      assert.deepEqual(result.data, { id: 7, slug: "mensal" });
    }
  });
});

describe("PaginationSearchParamsSchema", () => {
  it("aplica defaults quando parâmetros estão ausentes", () => {
    const result = PaginationSearchParamsSchema.safeParse({});
    assert.equal(result.success, true);
    if (result.success) {
      assert.deepEqual(result.data, {
        page: DEFAULT_PAGE,
        pageSize: DEFAULT_PAGE_SIZE,
      });
    }
  });

  it("aceita strings e números válidos dentro dos limites", () => {
    const fromStrings = PaginationSearchParamsSchema.safeParse({
      page: "3",
      pageSize: String(MAX_PAGE_SIZE),
    });
    assert.equal(fromStrings.success, true);
    if (fromStrings.success) {
      assert.deepEqual(fromStrings.data, { page: 3, pageSize: MAX_PAGE_SIZE });
    }

    const fromNumbers = PaginationSearchParamsSchema.safeParse({
      page: 2,
      pageSize: 25,
    });
    assert.equal(fromNumbers.success, true);
    if (fromNumbers.success) {
      assert.deepEqual(fromNumbers.data, { page: 2, pageSize: 25 });
    }
  });

  it("aplica fallback seguro para valores inválidos ou fora dos limites", () => {
    const result = PaginationSearchParamsSchema.safeParse({
      page: "0",
      pageSize: String(MAX_PAGE_SIZE + 1),
    });
    assert.equal(result.success, true);
    if (result.success) {
      assert.deepEqual(result.data, {
        page: DEFAULT_PAGE,
        pageSize: DEFAULT_PAGE_SIZE,
      });
    }

    const malformed = PaginationSearchParamsSchema.safeParse({
      page: "abc",
      pageSize: ["10", "20"],
    });
    assert.equal(malformed.success, true);
    if (malformed.success) {
      assert.deepEqual(malformed.data, {
        page: DEFAULT_PAGE,
        pageSize: DEFAULT_PAGE_SIZE,
      });
    }

    const floats = PaginationSearchParamsSchema.safeParse({
      page: 1.5,
      pageSize: -5,
    });
    assert.equal(floats.success, true);
    if (floats.success) {
      assert.deepEqual(floats.data, {
        page: DEFAULT_PAGE,
        pageSize: DEFAULT_PAGE_SIZE,
      });
    }
  });

  it("é reutilizável com .extend()", () => {
    const ListFilterSchema = PaginationSearchParamsSchema.extend({
      search: z.string().trim().optional(),
      status: z.enum(["active", "archived"]).catch("active"),
    });

    const result = ListFilterSchema.safeParse({
      page: "2",
      pageSize: "20",
      search: "  nubank  ",
      status: "invalido",
    });

    assert.equal(result.success, true);
    if (result.success) {
      assert.deepEqual(result.data, {
        page: 2,
        pageSize: 20,
        search: "nubank",
        status: "active",
      });
    }
  });
});
