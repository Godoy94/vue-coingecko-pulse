import type { Coin, Holding, PortfolioRow, SortDirection, SortKey } from "../types/crypto";

export function formatBRL(value: number | null | undefined, compact = false): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  if (compact) {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", notation: "compact", maximumFractionDigits: 2 }).format(value);
  }
  const abs = Math.abs(value);
  const digits = abs >= 1 ? 2 : abs >= 0.01 ? 4 : 8;
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2, maximumFractionDigits: digits }).format(value);
}

export function formatPercent(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
}

export function formatAmount(value: number): string {
  return value.toLocaleString("pt-BR", { maximumFractionDigits: 8 });
}

export function trendOf(value: number | null | undefined): "up" | "down" | "flat" {
  if (!value) return "flat";
  return value > 0 ? "up" : "down";
}

export function normalizeText(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

export function searchCoins(coins: Coin[], query: string): Coin[] {
  const q = normalizeText(query);
  if (!q) return coins;
  return coins.filter((c) => normalizeText(c.name).includes(q) || normalizeText(c.symbol).includes(q) || normalizeText(c.id).includes(q));
}

const SORTERS: Record<SortKey, (c: Coin) => number | string> = {
  rank: (c) => c.market_cap_rank ?? Number.MAX_SAFE_INTEGER,
  price: (c) => c.current_price ?? 0,
  change: (c) => c.price_change_percentage_24h ?? 0,
  marketCap: (c) => c.market_cap ?? 0,
  volume: (c) => c.total_volume ?? 0,
  name: (c) => c.name.toLowerCase(),
};

export function sortCoins(coins: Coin[], key: SortKey, direction: SortDirection): Coin[] {
  const get = SORTERS[key];
  const factor = direction === "asc" ? 1 : -1;
  return [...coins].sort((a, b) => {
    const va = get(a);
    const vb = get(b);
    if (typeof va === "string" && typeof vb === "string") return va.localeCompare(vb, "pt-BR") * factor;
    return ((va as number) - (vb as number)) * factor;
  });
}

export function defaultDirection(key: SortKey): SortDirection {
  return key === "rank" || key === "name" ? "asc" : "desc";
}

export interface MarketSummary {
  totalMarketCap: number;
  totalVolume: number;
  gainers: number;
  losers: number;
  best: Coin | null;
  worst: Coin | null;
  btcDominance: number;
}

export function summarizeMarket(coins: Coin[]): MarketSummary {
  const totalMarketCap = coins.reduce((s, c) => s + (c.market_cap ?? 0), 0);
  const totalVolume = coins.reduce((s, c) => s + (c.total_volume ?? 0), 0);
  const withChange = coins.filter((c) => c.price_change_percentage_24h !== null && c.price_change_percentage_24h !== undefined);
  const sorted = [...withChange].sort((a, b) => (b.price_change_percentage_24h ?? 0) - (a.price_change_percentage_24h ?? 0));
  const btc = coins.find((c) => c.id === "bitcoin");
  return {
    totalMarketCap,
    totalVolume,
    gainers: withChange.filter((c) => (c.price_change_percentage_24h ?? 0) > 0).length,
    losers: withChange.filter((c) => (c.price_change_percentage_24h ?? 0) < 0).length,
    best: sorted[0] ?? null,
    worst: sorted.length ? sorted[sorted.length - 1] : null,
    btcDominance: totalMarketCap && btc?.market_cap ? (btc.market_cap / totalMarketCap) * 100 : 0,
  };
}

export interface SparklineGeometry {
  line: string;
  area: string;
  positive: boolean;
  last: { x: number; y: number } | null;
}

export function buildSparkline(prices: number[] | undefined, width = 140, height = 40, padding = 3): SparklineGeometry {
  const data = (prices ?? []).filter((p) => Number.isFinite(p));
  if (data.length < 2) return { line: "", area: "", positive: true, last: null };
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const step = (width - padding * 2) / (data.length - 1);
  const pts = data.map((p, i) => ({
    x: padding + i * step,
    y: padding + (height - padding * 2) * (1 - (p - min) / range),
  }));
  const line = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(" ");
  const area = `${line} L${pts[pts.length - 1].x.toFixed(2)},${height} L${pts[0].x.toFixed(2)},${height} Z`;
  return { line, area, positive: data[data.length - 1] >= data[0], last: pts[pts.length - 1] };
}

/** Reduz a série para no máximo `max` pontos, preservando o último. */
export function downsample(prices: number[], max = 42): number[] {
  if (prices.length <= max) return prices;
  const step = (prices.length - 1) / (max - 1);
  return Array.from({ length: max }, (_, i) => prices[Math.round(i * step)]);
}

export function addHolding(holdings: Holding[], coin: Coin, amount: number, price: number): Holding[] {
  if (!(amount > 0) || !(price >= 0)) return holdings;
  const existing = holdings.find((h) => h.coinId === coin.id);
  if (!existing) {
    return [...holdings, { coinId: coin.id, symbol: coin.symbol, name: coin.name, image: coin.image, amount, avgPrice: price }];
  }
  const totalAmount = existing.amount + amount;
  const avgPrice = (existing.amount * existing.avgPrice + amount * price) / totalAmount;
  return holdings.map((h) => (h.coinId === coin.id ? { ...h, amount: totalAmount, avgPrice } : h));
}

export function removeHolding(holdings: Holding[], coinId: string): Holding[] {
  return holdings.filter((h) => h.coinId !== coinId);
}

export function portfolioRows(holdings: Holding[], coins: Coin[]): PortfolioRow[] {
  const prices = new Map(coins.map((c) => [c.id, c.current_price ?? 0]));
  return holdings.map((h) => {
    const currentPrice = prices.get(h.coinId) ?? h.avgPrice;
    const value = h.amount * currentPrice;
    const cost = h.amount * h.avgPrice;
    const profit = value - cost;
    return { ...h, currentPrice, value, cost, profit, profitPct: cost ? (profit / cost) * 100 : 0 };
  });
}

export function portfolioTotals(rows: PortfolioRow[]) {
  const value = rows.reduce((s, r) => s + r.value, 0);
  const cost = rows.reduce((s, r) => s + r.cost, 0);
  const profit = value - cost;
  return { value, cost, profit, profitPct: cost ? (profit / cost) * 100 : 0 };
}

export function parseDecimal(input: string): number {
  const clean = input.trim().replace(/\s/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".");
  const n = Number(clean);
  return Number.isFinite(n) ? n : NaN;
}
