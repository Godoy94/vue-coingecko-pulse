import type { Coin } from "../types/crypto";

export const COINGECKO_MARKETS_URL =
  "https://api.coingecko.com/api/v3/coins/markets?vs_currency=brl&order=market_cap_desc&per_page=30&page=1&sparkline=true";

export class ApiError extends Error {
  readonly status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function fetchMarkets(signal?: AbortSignal): Promise<Coin[]> {
  let response: Response;
  try {
    response = await fetch(COINGECKO_MARKETS_URL, { signal, headers: { Accept: "application/json" } });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiError("Sem conexão com a CoinGecko. Verifique sua internet e tente novamente.");
  }
  if (response.status === 429) {
    throw new ApiError("Limite de consultas da CoinGecko atingido. Aguarde cerca de um minuto e tente novamente.", 429);
  }
  if (!response.ok) throw new ApiError(`Erro ${response.status} ao consultar a CoinGecko.`, response.status);
  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new ApiError("A resposta da CoinGecko não é um JSON válido.");
  }
  if (!Array.isArray(data)) throw new ApiError("Formato inesperado na resposta da CoinGecko.");
  return data as Coin[];
}
