import { describe, expect, it } from "vitest";
import { formatCountdown, formatWait } from "./wait-time";

describe("tempo de espera", () => {
  it("usa segundos até um minuto e arredonda minutos para cima", () => {
    expect([0, 42, 60, 61, 840].map(formatWait)).toEqual(["1 s", "42 s", "1 min", "2 min", "14 min"]);
  });

  it("mostra a contagem com dois dígitos nos segundos", () => {
    expect([60, 42, 5].map(formatCountdown)).toEqual(["1:00", "0:42", "0:05"]);
  });
});
