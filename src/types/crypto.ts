export interface Coin {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number | null;
  market_cap: number | null;
  market_cap_rank: number | null;
  total_volume: number | null;
  high_24h: number | null;
  low_24h: number | null;
  price_change_percentage_24h: number | null;
  ath: number | null;
  ath_change_percentage: number | null;
  circulating_supply: number | null;
  last_updated?: string;
  sparkline_in_7d?: { price: number[] };
}

export type SortKey = "rank" | "price" | "change" | "marketCap" | "volume" | "name";
export type SortDirection = "asc" | "desc";

export interface Holding {
  coinId: string;
  symbol: string;
  name: string;
  image: string;
  amount: number;
  avgPrice: number;
}

export interface PortfolioRow extends Holding {
  currentPrice: number;
  value: number;
  cost: number;
  profit: number;
  profitPct: number;
}
