import type { Coin } from "../types/crypto";

function spark(start: number, end: number, n = 24): number[] {
  return Array.from({ length: n }, (_, i) => start + ((end - start) * i) / (n - 1) + Math.sin(i) * start * 0.01);
}

function coin(partial: Partial<Coin> & Pick<Coin, "id" | "symbol" | "name">): Coin {
  return {
    image: `https://example.com/${partial.id}.png`,
    current_price: 1,
    market_cap: 1,
    market_cap_rank: 1,
    total_volume: 1,
    high_24h: 1,
    low_24h: 1,
    price_change_percentage_24h: 0,
    ath: 1,
    ath_change_percentage: 0,
    circulating_supply: 1,
    sparkline_in_7d: { price: spark(1, 1.1) },
    ...partial,
  };
}

export const coinsFixture: Coin[] = [
  coin({ id: "bitcoin", symbol: "btc", name: "Bitcoin", current_price: 280170, market_cap: 5_638_258_244_725, market_cap_rank: 1, total_volume: 100_650_432_564, price_change_percentage_24h: 0.27, sparkline_in_7d: { price: spark(270000, 280000) } }),
  coin({ id: "ethereum", symbol: "eth", name: "Ethereum", current_price: 15230.5, market_cap: 1_830_000_000_000, market_cap_rank: 2, total_volume: 60_000_000_000, price_change_percentage_24h: 0.48, sparkline_in_7d: { price: spark(15000, 15300) } }),
  coin({ id: "tether", symbol: "usdt", name: "Tether", current_price: 5.52, market_cap: 900_000_000_000, market_cap_rank: 3, total_volume: 200_000_000_000, price_change_percentage_24h: -0.01 }),
  coin({ id: "solana", symbol: "sol", name: "Solana", current_price: 712.34, market_cap: 380_000_000_000, market_cap_rank: 4, total_volume: 20_000_000_000, price_change_percentage_24h: -1.38, sparkline_in_7d: { price: spark(740, 712) } }),
  coin({ id: "dogecoin", symbol: "doge", name: "Dogecoin", current_price: 0.8123, market_cap: 120_000_000_000, market_cap_rank: 5, total_volume: 5_000_000_000, price_change_percentage_24h: -1.19, sparkline_in_7d: { price: spark(0.83, 0.81) } }),
  coin({ id: "cardano", symbol: "ada", name: "Cardano", current_price: 2.45, market_cap: 88_000_000_000, market_cap_rank: 6, total_volume: 2_000_000_000, price_change_percentage_24h: 3.12 }),
];

export function mockMarketsFetch(body: unknown = coinsFixture, status = 200) {
  return vi.fn().mockResolvedValue({ ok: status >= 200 && status < 300, status, json: async () => body } as unknown as Response);
}
