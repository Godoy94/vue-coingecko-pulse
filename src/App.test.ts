import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App.vue";
import Sparkline from "./components/Sparkline.vue";
import { coinsFixture, mockMarketsFetch } from "./test/fixtures";

async function mountApp() {
  const wrapper = mount(App);
  await flushPromises();
  return wrapper;
}

function rowNames(wrapper: Awaited<ReturnType<typeof mountApp>>): string[] {
  return wrapper.findAll("tbody tr .coin-cell strong").map((n) => n.text());
}

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("fetch", mockMarketsFetch());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("App — CoinGecko Pulse", () => {
  it("carrega as cotações e mostra o resumo do mercado", async () => {
    const wrapper = await mountApp();
    expect(wrapper.find("h1").text()).toBe("CoinGecko Pulse");
    expect(wrapper.findAll("tbody tr")).toHaveLength(coinsFixture.length);
    expect(wrapper.find(".kpis").text()).toContain("Dominância do Bitcoin");
    expect(wrapper.text()).toContain("R$");
  });

  it("mostra o estado de carregamento", async () => {
    vi.stubGlobal("fetch", vi.fn().mockReturnValue(new Promise(() => {})));
    const wrapper = mount(App);
    await wrapper.vm.$nextTick();
    expect(wrapper.find(".state-loading").exists()).toBe(true);
  });

  it("renderiza uma sparkline SVG por moeda", async () => {
    const wrapper = await mountApp();
    expect(wrapper.findAllComponents(Sparkline)).toHaveLength(coinsFixture.length);
    expect(wrapper.findAll("svg.sparkline path").length).toBeGreaterThanOrEqual(coinsFixture.length * 2);
  });

  it("busca por nome ou símbolo", async () => {
    const wrapper = await mountApp();
    await wrapper.find("input[type=search]").setValue("sol");
    expect(rowNames(wrapper)).toEqual(["Solana"]);
  });

  it("mostra estado vazio quando a busca não encontra moedas", async () => {
    const wrapper = await mountApp();
    await wrapper.find("input[type=search]").setValue("zzzz");
    expect(wrapper.find(".state-empty").text()).toContain("Nenhuma criptomoeda encontrada");
  });

  it("ordena pela variação de 24h ao clicar no cabeçalho", async () => {
    const wrapper = await mountApp();
    const changeHeader = wrapper.findAll(".sort-btn").find((b) => b.text().startsWith("24h"))!;
    await changeHeader.trigger("click");
    expect(rowNames(wrapper)[0]).toBe("Cardano");
    await changeHeader.trigger("click");
    expect(rowNames(wrapper)[0]).toBe("Solana");
  });

  it("ordena por preço", async () => {
    const wrapper = await mountApp();
    const priceHeader = wrapper.findAll(".sort-btn").find((b) => b.text().startsWith("Preço"))!;
    await priceHeader.trigger("click");
    expect(rowNames(wrapper)[0]).toBe("Bitcoin");
    await priceHeader.trigger("click");
    expect(rowNames(wrapper)[0]).toBe("Dogecoin");
  });

  it("marca favoritas e filtra apenas favoritas", async () => {
    const wrapper = await mountApp();
    const stars = wrapper.findAll(".star-btn");
    await stars[1].trigger("click");
    await flushPromises();
    expect(JSON.parse(localStorage.getItem("coingecko-pulse:watchlist")!)).toEqual(["ethereum"]);
    await wrapper.find(".check input").setValue(true);
    expect(rowNames(wrapper)).toEqual(["Ethereum"]);
  });

  it("adiciona uma posição na carteira simulada e persiste", async () => {
    const wrapper = await mountApp();
    await wrapper.find("select").setValue("bitcoin");
    await wrapper.find("input[aria-label='Quantidade']").setValue("0,5");
    await wrapper.find(".holding-form").trigger("submit");
    await flushPromises();
    const saved = JSON.parse(localStorage.getItem("coingecko-pulse:portfolio")!);
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ coinId: "bitcoin", amount: 0.5, avgPrice: 280170 });
    expect(wrapper.find(".portfolio-summary").text()).toContain("Valor atual");
  });

  it("valida o formulário da carteira", async () => {
    const wrapper = await mountApp();
    await wrapper.find(".holding-form").trigger("submit");
    expect(wrapper.find(".form-error").text()).toContain("Escolha uma criptomoeda");
    await wrapper.find("select").setValue("solana");
    await wrapper.find(".holding-form").trigger("submit");
    expect(wrapper.find(".form-error").text()).toContain("quantidade");
  });

  it("remove uma posição da carteira", async () => {
    localStorage.setItem(
      "coingecko-pulse:portfolio",
      JSON.stringify([{ coinId: "ethereum", symbol: "eth", name: "Ethereum", image: "", amount: 2, avgPrice: 10000 }]),
    );
    const wrapper = await mountApp();
    expect(wrapper.findAll(".holding-list li")).toHaveLength(1);
    expect(wrapper.find(".portfolio-summary").text()).toContain("+");
    await wrapper.find(".remove-btn").trigger("click");
    await flushPromises();
    expect(wrapper.findAll(".holding-list li")).toHaveLength(0);
    expect(JSON.parse(localStorage.getItem("coingecko-pulse:portfolio")!)).toEqual([]);
  });

  it("mostra erro e permite tentar novamente", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    const wrapper = await mountApp();
    expect(wrapper.find(".state-error").text()).toContain("Sem conexão");
    vi.stubGlobal("fetch", mockMarketsFetch());
    await wrapper.find(".state-error button").trigger("click");
    await flushPromises();
    expect(wrapper.findAll("tbody tr")).toHaveLength(coinsFixture.length);
  });

  it("mostra estado vazio quando a API não retorna moedas", async () => {
    vi.stubGlobal("fetch", mockMarketsFetch([]));
    const wrapper = await mountApp();
    expect(wrapper.find(".state-empty").text()).toContain("Nenhuma criptomoeda retornada");
  });
});
