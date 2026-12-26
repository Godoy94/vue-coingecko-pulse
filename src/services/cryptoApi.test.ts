import { afterEach, describe, expect, it, vi } from "vitest";
import { coinsFixture, mockMarketsFetch } from "../test/fixtures";
import { COINGECKO_MARKETS_URL, fetchMarkets } from "./cryptoApi";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("services/cryptoApi", () => {
  it("usa a URL pública de mercados em BRL com sparkline", () => {
    expect(COINGECKO_MARKETS_URL).toContain("vs_currency=brl");
    expect(COINGECKO_MARKETS_URL).toContain("sparkline=true");
  });

  it("retorna a lista de moedas", async () => {
    const fetchMock = mockMarketsFetch();
    vi.stubGlobal("fetch", fetchMock);
    expect(await fetchMarkets()).toHaveLength(coinsFixture.length);
    expect(fetchMock).toHaveBeenCalledWith(COINGECKO_MARKETS_URL, expect.anything());
  });

  it("informa limite de consultas (429)", async () => {
    vi.stubGlobal("fetch", mockMarketsFetch({}, 429));
    await expect(fetchMarkets()).rejects.toMatchObject({ status: 429 });
  });

  it("informa erro de servidor", async () => {
    vi.stubGlobal("fetch", mockMarketsFetch({}, 503));
    await expect(fetchMarkets()).rejects.toThrow(/Erro 503/);
  });

  it("informa falha de conexão", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    await expect(fetchMarkets()).rejects.toThrow(/Sem conexão/);
  });

  it("rejeita formato inesperado", async () => {
    vi.stubGlobal("fetch", mockMarketsFetch({ status: "erro" }));
    await expect(fetchMarkets()).rejects.toThrow(/Formato inesperado/);
  });
});
