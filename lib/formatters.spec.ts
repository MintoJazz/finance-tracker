import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { formatCivilDate, formatDate, formatInstant } from "./formatters";

describe("formatCivilDate", () => {
  it("formata YYYY-MM-DD para DD/MM/YYYY puramente por string", () => {
    assert.equal(formatCivilDate("2026-11-29"), "29/11/2026");
    assert.equal(formatCivilDate("2026-01-05"), "05/01/2026");
    assert.equal(formatCivilDate("2024-02-29"), "29/02/2024");
  });

  it("retorna string vazia para entradas inválidas ou com hora", () => {
    assert.equal(formatCivilDate(""), "");
    assert.equal(formatCivilDate("2026-11-29T00:00:00Z"), "");
    assert.equal(formatCivilDate("29/11/2026"), "");
    assert.equal(formatCivilDate("2026-1-5"), "");
    assert.equal(formatCivilDate("2026-13-01"), "");
    assert.equal(formatCivilDate("2026-00-10"), "");
    assert.equal(formatCivilDate("2026-05-00"), "");
    assert.equal(formatCivilDate("2026-05-32"), "");
    assert.equal(formatCivilDate("invalida"), "");
  });
});

describe("formatInstant", () => {
  it("formata instante no fuso padrão America/Sao_Paulo (pt-BR)", () => {
    // 2026-05-10T01:30:00Z corresponde a 2026-05-09 22:30 em America/Sao_Paulo (UTC-3)
    const instant = new Date("2026-05-10T01:30:00.000Z");
    assert.equal(formatInstant(instant), "09/05/2026");
  });

  it("inclui horário quando includeTime é true", () => {
    const instant = new Date("2026-05-10T01:30:00.000Z");
    assert.equal(
      formatInstant(instant, { includeTime: true }),
      "09/05/2026, 22:30",
    );
  });

  it("respeita timeZone explícito", () => {
    const instant = new Date("2026-05-10T01:30:00.000Z");
    assert.equal(formatInstant(instant, { timeZone: "UTC" }), "10/05/2026");
    assert.equal(
      formatInstant(instant, { timeZone: "UTC", includeTime: true }),
      "10/05/2026, 01:30",
    );
  });

  it("retorna string vazia para Date inválido", () => {
    assert.equal(formatInstant(new Date(Number.NaN)), "");
  });
});

describe("formatDate (legado @deprecated)", () => {
  it("mantém compatibilidade com chamadores legados", () => {
    assert.equal(formatDate("2026-11-29"), "29/11/2026");
    assert.equal(formatDate(null), "");
    assert.equal(formatDate(undefined), "");
  });
});
