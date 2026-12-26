<script setup lang="ts">
import { computed, ref } from "vue";
import type { Coin, Holding } from "../types/crypto";
import { formatAmount, formatBRL, formatPercent, parseDecimal, portfolioRows, portfolioTotals } from "../utils/crypto";

const props = defineProps<{ holdings: Holding[]; coins: Coin[] }>();
const emit = defineEmits<{ add: [coin: Coin, amount: number, price: number]; remove: [coinId: string] }>();

const selectedId = ref("");
const amountInput = ref("");
const priceInput = ref("");
const formError = ref("");

const rows = computed(() => portfolioRows(props.holdings, props.coins));
const totals = computed(() => portfolioTotals(rows.value));
const selected = computed(() => props.coins.find((c) => c.id === selectedId.value) ?? null);

function onSelect() {
  if (selected.value?.current_price !== null && selected.value?.current_price !== undefined) {
    priceInput.value = String(selected.value.current_price).replace(".", ",");
  }
}

function submit() {
  formError.value = "";
  if (!selected.value) {
    formError.value = "Escolha uma criptomoeda.";
    return;
  }
  const amount = parseDecimal(amountInput.value);
  const price = parseDecimal(priceInput.value);
  if (!(amount > 0)) {
    formError.value = "Informe uma quantidade maior que zero.";
    return;
  }
  if (!(price >= 0)) {
    formError.value = "Informe um preço médio válido.";
    return;
  }
  emit("add", selected.value, amount, price);
  amountInput.value = "";
}
</script>

<template>
  <section class="panel portfolio" aria-labelledby="portfolio-title">
    <div class="panel-head">
      <h2 id="portfolio-title">Carteira simulada</h2>
      <span class="badge">salva no navegador</span>
    </div>

    <form class="holding-form" @submit.prevent="submit">
      <label>
        <span>Moeda</span>
        <select v-model="selectedId" aria-label="Criptomoeda da carteira" @change="onSelect">
          <option value="">Selecione…</option>
          <option v-for="c in coins" :key="c.id" :value="c.id">{{ c.name }} ({{ c.symbol.toUpperCase() }})</option>
        </select>
      </label>
      <div class="form-row">
        <label>
          <span>Quantidade</span>
          <input v-model="amountInput" inputmode="decimal" placeholder="0,5" aria-label="Quantidade" />
        </label>
        <label>
          <span>Preço médio (R$)</span>
          <input v-model="priceInput" inputmode="decimal" placeholder="0,00" aria-label="Preço médio em reais" />
        </label>
      </div>
      <p v-if="formError" class="form-error" role="alert">{{ formError }}</p>
      <button type="submit" class="btn btn-primary full">Adicionar à carteira</button>
    </form>

    <div v-if="rows.length" class="portfolio-summary">
      <div><span class="muted small">Valor atual</span><strong>{{ formatBRL(totals.value) }}</strong></div>
      <div>
        <span class="muted small">Lucro / prejuízo</span>
        <strong :class="totals.profit >= 0 ? 'up' : 'down'">{{ formatBRL(totals.profit) }} ({{ formatPercent(totals.profitPct) }})</strong>
      </div>
    </div>
    <p v-else class="muted small empty-portfolio">Sua carteira está vazia. Adicione moedas para simular ganhos e perdas com os preços atuais.</p>

    <ul v-if="rows.length" class="holding-list">
      <li v-for="r in rows" :key="r.coinId">
        <img :src="r.image" :alt="`Logo ${r.name}`" width="26" height="26" loading="lazy" />
        <div class="holding-info">
          <strong>{{ r.symbol.toUpperCase() }}</strong>
          <small class="muted">{{ formatAmount(r.amount) }} × {{ formatBRL(r.currentPrice) }}</small>
        </div>
        <div class="holding-values">
          <strong>{{ formatBRL(r.value) }}</strong>
          <small :class="r.profit >= 0 ? 'up' : 'down'">{{ formatPercent(r.profitPct) }}</small>
        </div>
        <button type="button" class="remove-btn" :aria-label="`Remover ${r.name} da carteira`" @click="emit('remove', r.coinId)">✕</button>
      </li>
    </ul>
  </section>
</template>
