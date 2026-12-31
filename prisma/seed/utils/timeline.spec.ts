import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { addCivilDays } from "@/lib/civil-date";
import { addCivilMonths, createTimeline } from "./timeline";

/** Todos os dias de 2027 e 2028: inclui 29 de fevereiro e duas viradas de ano. */
const DAYS = Array.from({ length: 731 }, (_, index) => new Date(2027, 0, 1 + index, 12));
const everyDay = (check: (timeline: ReturnType<typeof createTimeline>) => void) => () =>
  DAYS.map(createTimeline).forEach(check);

describe("createTimeline", () => {
  it("limita o dia ao último do mês e atravessa o ano", () => {
    const timeline = createTimeline(new Date(2026, 11, 31, 12));
    assert.equal(timeline.day(1), "2027-01-01");
    assert.equal(timeline.inMonth(-1, 31), "2026-11-30");
    assert.equal(timeline.inMonth(2, 31), "2027-02-28");
    assert.equal(timeline.inYear(1, 1, 1), "2027-01-01");
    assert.equal(addCivilMonths("2027-12-31", 2), "2028-02-29");
  });

  it("não deixa dinheiro sair com data futura", everyDay(({ upToToday, day, today }) => {
    assert.equal(upToToday(day(3)), today);
    assert.equal(upToToday(day(-3)), day(-3));
  }));

  it("repeatableDay fica do lado pedido de hoje, num dia que existe em todo mês", everyDay(({ repeatableDay, today }) => {
    for (const offset of [-5, -1, 1, 5]) {
      const civil = repeatableDay(offset);
      assert.ok(Number(civil.slice(8)) <= 28);
      assert.equal(civil < today, offset < 0, `${today} ${offset} -> ${civil}`);
    }
  }));

  it("cardCycle mantém hoje dentro da fatura aberta e a anterior vencida", everyDay((timeline) => {
    const { day, today } = timeline;
    const { closingDay, dueDay, opens, closes, due } = timeline.cardCycle();
    assert.ok(closingDay <= 28 && dueDay <= 28);
    assert.ok(opens(0) < day(-7) && closes(0) > day(5), `${today}: ${opens(0)} a ${closes(0)}`);
    assert.ok(due(-1) < day(-3), `${today}: a fatura anterior vence em ${due(-1)}`);
    for (const invoice of [-3, -2, -1, 0]) {
      assert.ok(due(invoice) > closes(invoice));
      assert.equal(opens(invoice), addCivilDays(closes(invoice - 1), 1));
    }
  }));
});
