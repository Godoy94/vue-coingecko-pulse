<script setup lang="ts">
import { computed } from "vue";
import { buildSparkline, downsample } from "../utils/crypto";

const props = withDefaults(defineProps<{ prices?: number[]; width?: number; height?: number; label?: string }>(), {
  prices: () => [],
  width: 140,
  height: 40,
  label: "Variação em 7 dias",
});

const geo = computed(() => buildSparkline(downsample(props.prices), props.width, props.height));
const uid = Math.random().toString(36).slice(2, 8);
</script>

<template>
  <svg
    v-if="geo.line"
    class="sparkline"
    :class="geo.positive ? 'spark-up' : 'spark-down'"
    :viewBox="`0 0 ${width} ${height}`"
    :width="width"
    :height="height"
    role="img"
    :aria-label="`${label}: ${geo.positive ? 'alta' : 'queda'} em 7 dias`"
  >
    <defs>
      <linearGradient :id="`sg-${uid}`" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="currentColor" stop-opacity="0.35" />
        <stop offset="100%" stop-color="currentColor" stop-opacity="0" />
      </linearGradient>
    </defs>
    <path :d="geo.area" :fill="`url(#sg-${uid})`" />
    <path :d="geo.line" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" />
    <circle v-if="geo.last" :cx="geo.last.x" :cy="geo.last.y" r="2.2" fill="currentColor" />
  </svg>
  <span v-else class="muted small">—</span>
</template>
