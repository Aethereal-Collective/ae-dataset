# Aethereal Data Changelog

All notable changes to dataset collectors, data-cleaning rules, calculations, and methodology documentation are recorded here.

## 2026-12-09

### Critical Data Fixes
- **`crypto-prices` & `crypto-features` (Sub-cent price precision bug):** Replaced fixed 4-decimal rounding in `daily()` with adaptive precision (`roundPrice` in `shared/market-clean.ts`: up to 10 decimals for prices `< $0.01`, 6 decimals for `< $1`, 4 decimals for `>= $1`). This fixes 3,635 rows (`SHIB-USD`: 2,303 rows; `PEPE24478-USD`: 1,332 rows) that previously rounded down to `0` and broke derived returns/drawdowns.
- **All 6 Yahoo Finance OHLC market datasets (`idx-stock-prices`, `sp500-stock-prices`, `global-indices`, `commodity-prices`, `fx-rates`, `crypto-prices`):** Added OHLC envelope normalization (`normalizeOhlcBar`) enforcing `low <= min(open, high, low, close) <= max(open, high, low, close) <= high` without altering `open`, `close`, or `adj_close`. Fixes upstream Yahoo Finance vendor anomalies across `idx-stock-prices` (308 rows), `sp500-stock-prices` (1 row), `global-indices` (1 row), `commodity-prices` (6,668 rows), `fx-rates` (6,046 rows), and `crypto-prices` (18 rows).
- **`idx-stock-prices`, `sp500-stock-prices`, & `idx-stock-features` (Market-holiday placeholder bars):** Added `dropFlatZeroVolume` filtering (`cleanMarketBars`) to remove upstream Yahoo Finance market-holiday / non-trading placeholder bars where `volume === 0`, `open === high === low === close`, and `close === prevClose` (~38,708 rows in `idx-stock-prices`, ~3,339 rows in `sp500-stock-prices`). Preserves genuine price-moving sessions even when Yahoo Finance fails to report volume (such as `TLKM` `2013-04-23`).
- **`idx-stock-features` & `crypto-features` (Zero-price division guard):** Added `px[i - n] > 0` and `peak > 0` guards in `features()` and `returnsByDate()` so zero-price inputs can never produce `NaN` or `Infinity`.
- **`idx-stock-prices` & `idx-stock-features` (Active ticker universe):** Removed delisted/unavailable tickers (`WSKT`, `SRIL`) from `IDX` and updated descriptions from "120" to the exact active count of **114 IDX stocks**.

### Documentation & Transparency
- Added explicit **Methodology & Data Quality** and **Changelog** sections to every `/datasets/<slug>` page, API response (`/api/datasets/<slug>`), and `llms-full.txt`.
- Surfaced public upstream data source attribution directly on every dataset page.
- Explicitly documented:
  - `idx-stock-features`: `2010-01-01` warm-up window for `drawdown` (cumulative high since `2010-01-01`, sliced to `>= 2015-01-01`), `adj_close` vs split-adjusted `close` column usage.
  - `crypto-features`: `2014-01-01` warm-up window for `drawdown` (sliced to `>= 2017-01-01`).
  - `idx-stock-prices` & `sp500-stock-prices`: OHLC columns are retroactively split-adjusted (not raw exchange prices), while `adj_close` adjusts for splits (including reverse splits) and cash dividends.
  - `commodity-prices`: historic negative WTI Crude Oil (`CL=F`) close of `-$37.63` in April 2020 is real market history and intentionally preserved.
  - `cross-asset-daily`, `defi-protocol-status`, `hacks-enriched`, `stablecoin-flows-by-chain`, and `phishing-domains-labeled`: exact alignment, classification, CPI-adjustment, and edit-distance rules.
