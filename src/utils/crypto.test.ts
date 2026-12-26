import { describe, expect, it } from "vitest";
import { coinsFixture } from "../test/fixtures";
import {
  addHolding,
  buildSparkline,
  defaultDirection,
  downsample,
  formatBRL,
  formatPercent,
  parseDecimal,
  portfolioRows,
  portfolioTotals,
  removeHolding,
  searchCoins,
  sortCoins,
  summarizeMarket,
  trendOf,
} from "./crypto";
import type { Holding } from "../types/crypto";

describe("utils/crypto", () => {
  it("formata valores em reais", () => {
    expect(formatBRL(280170)).toBe("R$\u00a0280.170,00");
    expect(formatBRL(0.8123)).toContain("0,8123");
    expect(formatBRL(null)).toBe("—");
    expect(formatBRL(5_638_258_244_725, true)).toMatch(/tri/);
  });

  it("formata percentuais com sinal", () => {
    expect(formatPercent(1.5)).toBe("+1,50%");
    expect(formatPercent(-1.384)).toBe("-1,38%");
    expect(formatPercent(null)).toBe("—");
  });

  it("indica a tendência", () => {
    expect(trendOf(2)).toBe("up");
    expect(trendOf(-2)).toBe("down");
    expect(trendOf(0)).toBe("flat");
    expect(trendOf(null)).toBe("flat");
  });

  it("busca por nome, símbolo ou id", () => {
    expect(searchCoins(coinsFixture, "ETH").map((c) => c.id)).toEqual(["ethereum", "tether"]);
    expect(searchCoins(coinsFixture, "ethereum").map((c) => c.id)).toEqual(["ethereum"]);
    expect(searchCoins(coinsFixture, "doge")).toHaveLength(1);
    expect(searchCoins(coinsFixture, "  ")).toHaveLength(6);
  });

  it("ordena por preço, variação e nome", () => {
    expect(sortCoins(coinsFixture, "price", "desc")[0].id).toBe("bitcoin");
    expect(sortCoins(coinsFixture, "change", "desc")[0].id).toBe("cardano");
    expect(sortCoins(coinsFixture, "change", "asc")[0].id).toBe("solana");
    expect(sortCoins(coinsFixture, "name", "asc")[0].id).toBe("bitcoin");
    expect(sortCoins(coinsFixture, "rank", "asc").map((c) => c.market_cap_rank)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(coinsFixture[0].id).toBe("bitcoin");
  });

  it("define a direção padrão de cada coluna", () => {
    expect(defaultDirection("rank")).toBe("asc");
    expect(defaultDirection("name")).toBe("asc");
    expect(defaultDirection("marketCap")).toBe("desc");
  });

  it("resume o mercado", () => {
    const s = summarizeMarket(coinsFixture);
    expect(s.gainers).toBe(3);
    expect(s.losers).toBe(3);
    expect(s.best?.id).toBe("cardano");
    expect(s.worst?.id).toBe("solana");
    expect(s.btcDominance).toBeGreaterThan(50);
    expect(summarizeMarket([]).best).toBeNull();
  });

  it("gera a geometria da sparkline", () => {
    const up = buildSparkline([1, 2, 3]);
    expect(up.line.startsWith("M")).toBe(true);
    expect(up.area.endsWith("Z")).toBe(true);
    expect(up.positive).toBe(true);
    expect(buildSparkline([3, 2, 1]).positive).toBe(false);
    expect(buildSparkline([1]).line).toBe("");
    expect(buildSparkline(undefined).last).toBeNull();
  });

  it("reduz séries longas preservando o último ponto", () => {
    const data = Array.from({ length: 168 }, (_, i) => i);
    const reduced = downsample(data, 42);
    expect(reduced).toHaveLength(42);
    expect(reduced[41]).toBe(167);
    expect(downsample([1, 2, 3])).toEqual([1, 2, 3]);
  });

  it("adiciona posições e recalcula o preço médio", () => {
    let holdings: Holding[] = addHolding([], coinsFixture[0], 1, 200000);
    holdings = addHolding(holdings, coinsFixture[0], 1, 300000);
    expect(holdings).toHaveLength(1);
    expect(holdings[0]).toMatchObject({ amount: 2, avgPrice: 250000 });
    expect(addHolding(holdings, coinsFixture[1], 0, 10)).toBe(holdings);
  });

  it("calcula valor, lucro e remove posições", () => {
    const holdings: Holding[] = [
      { coinId: "bitcoin", symbol: "btc", name: "Bitcoin", image: "", amount: 0.5, avgPrice: 200000 },
      { coinId: "solana", symbol: "sol", name: "Solana", image: "", amount: 10, avgPrice: 800 },
    ];
    const rows = portfolioRows(holdings, coinsFixture);
    expect(rows[0].value).toBeCloseTo(140085);
    expect(rows[0].profit).toBeCloseTo(40085);
    expect(rows[1].profit).toBeLessThan(0);
    const totals = portfolioTotals(rows);
    expect(totals.cost).toBeCloseTo(108000);
    expect(removeHolding(holdings, "bitcoin")).toHaveLength(1);
  });

  it("interpreta números no formato brasileiro", () => {
    expect(parseDecimal("0,5")).toBe(0.5);
    expect(parseDecimal("1.234,56")).toBe(1234.56);
    expect(parseDecimal("12.5")).toBe(12.5);
    expect(parseDecimal("abc")).toBeNaN();
  });
});
