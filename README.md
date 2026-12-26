# CoinGecko Pulse

Painel de criptomoedas em Reais (BRL) construído com **Vue 3.5.48** (`<script setup lang="ts">`, Composition API + composables) e **TypeScript**, consumindo a **CoinGecko Public Markets API** (pública e sem chave de API).

![Captura de tela do CoinGecko Pulse](docs/screenshot.png)

## Funcionalidades

- **Top 30 criptomoedas por valor de mercado**, com preços em Reais (BRL).
- **Sparklines SVG de 7 dias** para cada moeda, coloridas conforme alta ou queda no período.
- **Variação de 24h** com destaque visual para altas e baixas.
- **Resumo do mercado**: valor de mercado e volume somados, dominância do Bitcoin entre as 30 maiores, quantidade de altas/baixas e destaques do dia.
- **Busca** por nome, símbolo ou id.
- **Ordenação** por ranking, nome, preço, variação 24h, valor de mercado e volume, alternando crescente/decrescente.
- **Favoritas** com estrela e filtro "Só favoritas", salvas no `localStorage`.
- **Carteira simulada**: adicione quantidade e preço médio (aceita vírgula decimal), veja valor atual, lucro/prejuízo por moeda e total, com persistência no `localStorage`.
- **Atualização manual** das cotações e horário da última atualização.
- **Estados de carregamento, erro com nova tentativa (incluindo limite de consultas 429) e resultado vazio**.
- Layout responsivo e interface em português (pt-BR).

## API utilizada

- `GET https://api.coingecko.com/api/v3/coins/markets?vs_currency=brl&order=market_cap_desc&per_page=30&page=1&sparkline=true`

## Stack

- **Vue 3.5.48** (Composition API + `<script setup lang="ts">` + composables)
- **TypeScript 6** (modo estrito + `vue-tsc`)
- **Vite 8** + `@vitejs/plugin-vue`
- **Vitest 5** + `@vue/test-utils` + jsdom (testes com `fetch` mockado, sem rede)
- **ESLint 10** + `eslint-plugin-vue` + `typescript-eslint`
- **GitHub Actions** (CI em Node 22: lint, testes e build)

## Estrutura de pastas

```text
src/
├── components/ (Sparkline, PortfolioPanel, StatePanel)
├── composables/ (useLocalStorage)
├── services/ (cryptoApi)
├── types/ (crypto)
├── utils/ (crypto: formatação, busca, ordenação, sparkline, carteira)
├── test/ (fixtures)
├── App.vue
├── main.ts
└── style.css
```

## Como rodar

```bash
npm install
npm run dev      # servidor de desenvolvimento
npm run lint     # ESLint
npm test         # testes unitários e de componente
npm run build    # checagem de tipos + build de produção
npm run preview  # pré-visualiza o build
```

Nenhuma chave de API é necessária. Os valores são informativos e não são recomendação de investimento.
