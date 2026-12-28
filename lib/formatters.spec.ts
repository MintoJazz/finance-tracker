import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  formatCivilDate,
  formatCivilDateLabel,
  formatCivilPeriod,
  formatDate,
  formatInstant,
  formatMoneyShort,
  formatRelativeInstant,
  formatRelativeCivilDate,
} from "./formatters";

describe("formatRelativeCivilDate", () => {
  const today = new Date(2026, 11, 16, 9, 30);

  it("no mesmo dia diz hoje, a qualquer hora", () => {
    assert.equal(formatRelativeCivilDate("2026-12-16", today), "hoje");
  });

  it("nos demais dias, a distância em dias civis", () => {
    assert.equal(formatRelativeCivilDate("2026-12-15", today), "há 1 dia");
    assert.equal(formatRelativeCivilDate("2026-10-16", today), "há 2 meses");
    assert.equal(formatRelativeCivilDate("2026-12-19", today), "em 3 dias");
  });

  it("data malformada não vira texto", () => {
    assert.equal(formatRelativeCivilDate("ontem", today), "");
  });
});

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

describe("formatMoneyShort", () => {
  it("omite símbolo e centavos quando o valor é inteiro", () => {
    assert.equal(formatMoneyShort(3_500_000), "35.000");
    assert.equal(formatMoneyShort(0), "0");
  });

  it("mantém duas casas quando há centavos", () => {
    assert.equal(formatMoneyShort(123_450), "1.234,50");
  });
});

describe("formatCivilDateLabel", () => {
  const today = new Date(2026, 11, 11, 12);

  it("mostra dia da semana, dia e mês no ano atual", () => {
    assert.equal(formatCivilDateLabel("2026-10-05", today), "Seg, 5 de outubro");
  });

  it("acrescenta o ano quando não é o atual", () => {
    assert.equal(formatCivilDateLabel("2025-10-05", today), "Dom, 5 de outubro de 2025");
  });

  it("devolve a entrada quando não é data civil", () => {
    assert.equal(formatCivilDateLabel("ontem", today), "ontem");
  });
});

describe("formatRelativeInstant", () => {
  it("descreve a distância até agora com sufixo", () => {
    const twoMonthsAgo = new Date(Date.now() - 61 * 24 * 60 * 60 * 1000);
    assert.equal(formatRelativeInstant(twoMonthsAgo), "há 2 meses");
  });

  it("retorna vazio para data inválida", () => {
    assert.equal(formatRelativeInstant(new Date("x")), "");
  });
});

describe("formatCivilPeriod", () => {
  it("escreve as duas datas por extenso", () => {
    assert.equal(formatCivilPeriod("2026-12-01", "2026-12-31"), "01/12/2026 a 31/12/2026");
  });
});
