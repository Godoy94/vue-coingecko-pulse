<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import PortfolioPanel from "./components/PortfolioPanel.vue";
import Sparkline from "./components/Sparkline.vue";
import StatePanel from "./components/StatePanel.vue";
import { useLocalStorage } from "./composables/useLocalStorage";
import { fetchMarkets } from "./services/cryptoApi";
import { defaultDirection, formatBRL, formatPercent, searchCoins, sortCoins, summarizeMarket, trendOf } from "./utils/crypto";
import type { Coin, Holding, SortDirection, SortKey } from "./types/crypto";

const coins = ref<Coin[]>([]);
const loading = ref(false);
const error = ref("");
const updatedAt = ref<Date | null>(null);

const query = ref("");
const sortKey = ref<SortKey>("rank");
const sortDirection = ref<SortDirection>("asc");
const onlyWatchlist = ref(false);

const watchlist = useLocalStorage<string[]>("coingecko-pulse:watchlist", []);
const holdings = useLocalStorage<Holding[]>("coingecko-pulse:portfolio", []);

const filtered = computed(() => {
  const base = onlyWatchlist.value ? coins.value.filter((c) => watchlist.value.includes(c.id)) : coins.value;
  return sortCoins(searchCoins(base, query.value), sortKey.value, sortDirection.value);
});
const summary = computed(() => summarizeMarket(coins.value));

const columns: { key: SortKey; label: string; className?: string }[] = [
  { key: "rank", label: "#" },
  { key: "name", label: "Moeda" },
  { key: "price", label: "Preço (R$)", className: "num" },
  { key: "change", label: "24h", className: "num" },
  { key: "marketCap", label: "Valor de mercado", className: "num hide-md" },
  { key: "volume", label: "Volume 24h", className: "num hide-lg" },
];

let requestId = 0;

async function load() {
  const id = ++requestId;
  loading.value = true;
  error.value = "";
  try {
    const data = await fetchMarkets();
    if (id !== requestId) return;
    coins.value = data;
    updatedAt.value = new Date();
  } catch (err) {
    if (id !== requestId) return;
    coins.value = [];
    error.value = err instanceof Error ? err.message : "Erro inesperado ao consultar a CoinGecko.";
  } finally {
    if (id === requestId) loading.value = false;
  }
}

function toggleSort(key: SortKey) {
  if (sortKey.value === key) sortDirection.value = sortDirection.value === "asc" ? "desc" : "asc";
  else {
    sortKey.value = key;
    sortDirection.value = defaultDirection(key);
  }
}

function sortIndicator(key: SortKey): string {
  if (sortKey.value !== key) return "";
  return sortDirection.value === "asc" ? " ▲" : " ▼";
}

function toggleWatch(id: string) {
  watchlist.value = watchlist.value.includes(id) ? watchlist.value.filter((w) => w !== id) : [...watchlist.value, id];
}

function addToPortfolio(coin: Coin, amount: number, price: number) {
  const existing = holdings.value.find((h) => h.coinId === coin.id);
  if (!existing) {
    holdings.value = [...holdings.value, { coinId: coin.id, symbol: coin.symbol, name: coin.name, image: coin.image, amount, avgPrice: price }];
    return;
  }
  const totalAmount = existing.amount + amount;
  const avgPrice = (existing.amount * existing.avgPrice + amount * price) / totalAmount;
  holdings.value = holdings.value.map((h) => (h.coinId === coin.id ? { ...h, amount: totalAmount, avgPrice } : h));
}

function removeFromPortfolio(coinId: string) {
  holdings.value = holdings.value.filter((h) => h.coinId !== coinId);
}

const updatedLabel = computed(() =>
  updatedAt.value ? updatedAt.value.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "",
);

onMounted(load);
</script>

<template>
  <div class="app-shell">
    <header class="hero">
      <div class="container hero-inner">
        <div class="brand">
          <span class="brand-icon" aria-hidden="true">📈</span>
          <div>
            <p class="eyebrow">Mercado cripto · BRL</p>
            <h1>CoinGecko Pulse</h1>
            <p class="subtitle">Acompanhe as 30 maiores criptomoedas em Reais, com sparklines de 7 dias e uma carteira simulada.</p>
          </div>
        </div>
        <div class="hero-actions">
          <span v-if="updatedLabel" class="muted small">Atualizado às {{ updatedLabel }}</span>
          <button type="button" class="btn" :disabled="loading" @click="load">↻ Atualizar</button>
        </div>
      </div>
    </header>

    <main class="container">
      <StatePanel v-if="loading && !coins.length" kind="loading" message="Carregando cotações da CoinGecko…" />
      <StatePanel v-else-if="error" kind="error" :message="error" @retry="load" />
      <StatePanel v-else-if="!coins.length" kind="empty" message="Nenhuma criptomoeda retornada pela CoinGecko no momento." />
      <template v-else>
        <section class="kpis" aria-label="Resumo do mercado">
          <div class="kpi">
            <span class="kpi-label">Valor de mercado (top 30)</span>
            <strong>{{ formatBRL(summary.totalMarketCap, true) }}</strong>
            <small class="muted">Volume 24h: {{ formatBRL(summary.totalVolume, true) }}</small>
          </div>
          <div class="kpi">
            <span class="kpi-label">Dominância do Bitcoin</span>
            <strong>{{ summary.btcDominance.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) }}%</strong>
            <small class="muted">entre as 30 maiores</small>
          </div>
          <div class="kpi">
            <span class="kpi-label">Altas / baixas em 24h</span>
            <strong><span class="up">{{ summary.gainers }}</span> / <span class="down">{{ summary.losers }}</span></strong>
            <small class="muted">moedas em alta e em queda</small>
          </div>
          <div class="kpi">
            <span class="kpi-label">Destaques 24h</span>
            <strong class="kpi-small">
              <span v-if="summary.best" class="up">▲ {{ summary.best.symbol.toUpperCase() }} {{ formatPercent(summary.best.price_change_percentage_24h) }}</span>
            </strong>
            <small v-if="summary.worst" class="down">▼ {{ summary.worst.symbol.toUpperCase() }} {{ formatPercent(summary.worst.price_change_percentage_24h) }}</small>
          </div>
        </section>

        <div class="layout">
          <section class="panel table-panel">
            <div class="toolbar">
              <label class="search">
                <span class="sr-only">Buscar criptomoeda</span>
                <span aria-hidden="true">🔎</span>
                <input v-model="query" type="search" placeholder="Buscar por nome ou símbolo (ex.: eth)" />
              </label>
              <label class="check">
                <input v-model="onlyWatchlist" type="checkbox" />
                <span>★ Só favoritas ({{ watchlist.length }})</span>
              </label>
            </div>

            <StatePanel
              v-if="!filtered.length"
              kind="empty"
              :message="onlyWatchlist && !watchlist.length ? 'Você ainda não marcou favoritas. Clique na estrela ao lado de uma moeda.' : 'Nenhuma criptomoeda encontrada para esta busca.'"
            />
            <div v-else class="table-wrap">
              <table class="coins-table">
                <thead>
                  <tr>
                    <th class="watch-col"><span class="sr-only">Favorita</span></th>
                    <th v-for="col in columns" :key="col.key" :class="col.className" :aria-sort="sortKey === col.key ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'">
                      <button type="button" class="sort-btn" @click="toggleSort(col.key)">{{ col.label }}{{ sortIndicator(col.key) }}</button>
                    </th>
                    <th class="spark-col">7 dias</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="c in filtered" :key="c.id">
                    <td class="watch-col">
                      <button
                        type="button"
                        class="star-btn"
                        :class="{ on: watchlist.includes(c.id) }"
                        :aria-pressed="watchlist.includes(c.id)"
                        :aria-label="watchlist.includes(c.id) ? `Remover ${c.name} das favoritas` : `Favoritar ${c.name}`"
                        @click="toggleWatch(c.id)"
                      >
                        {{ watchlist.includes(c.id) ? "★" : "☆" }}
                      </button>
                    </td>
                    <td class="rank muted">{{ c.market_cap_rank ?? "—" }}</td>
                    <td>
                      <div class="coin-cell">
                        <img :src="c.image" :alt="`Logo ${c.name}`" width="28" height="28" loading="lazy" />
                        <div>
                          <strong>{{ c.name }}</strong>
                          <small class="muted">{{ c.symbol.toUpperCase() }}</small>
                        </div>
                      </div>
                    </td>
                    <td class="num">{{ formatBRL(c.current_price) }}</td>
                    <td class="num">
                      <span class="change" :class="trendOf(c.price_change_percentage_24h)">{{ formatPercent(c.price_change_percentage_24h) }}</span>
                    </td>
                    <td class="num hide-md">{{ formatBRL(c.market_cap, true) }}</td>
                    <td class="num hide-lg">{{ formatBRL(c.total_volume, true) }}</td>
                    <td class="spark-col"><Sparkline :prices="c.sparkline_in_7d?.price" :label="`${c.name} em 7 dias`" /></td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p class="muted small table-foot">Exibindo {{ filtered.length }} de {{ coins.length }} criptomoedas.</p>
          </section>

          <aside class="side">
            <PortfolioPanel :holdings="holdings" :coins="coins" @add="addToPortfolio" @remove="removeFromPortfolio" />
          </aside>
        </div>
      </template>
    </main>

    <footer class="footer">
      <div class="container">
        Dados: <a href="https://www.coingecko.com/" target="_blank" rel="noopener">CoinGecko</a> · valores informativos, não são recomendação de investimento. Projeto de portfólio em Vue 3 + TypeScript.
      </div>
    </footer>
  </div>
</template>
