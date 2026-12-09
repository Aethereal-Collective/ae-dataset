// Pure data-hygiene helpers for Yahoo Finance OHLCV market series.
// Shared between collectors and unit tests so every cleaning rule is deterministic and verified.

export interface OhlcBar {
	date: string;
	open: number | null;
	high: number | null;
	low: number | null;
	close: number | null;
	adj_close: number | null;
	volume: number | null;
}

/**
 * Adaptive price rounding so sub-cent assets (e.g. SHIB-USD, PEPE24478-USD) never collapse to 0,
 * while standard equity/index/commodity prices stay compact at 4 decimals.
 */
export function roundPrice(n: number | null | undefined): number | null {
	if (n == null || !Number.isFinite(n)) return null;
	const abs = Math.abs(n);
	if (abs > 0 && abs < 0.0001) return Number(n.toPrecision(6));
	const digits = abs < 1 ? 6 : 4;
	const factor = 10 ** digits;
	return Math.round(n * factor) / factor;
}

/**
 * Enforce the fundamental OHLC envelope invariant (low <= min(O,H,L,C) <= max(O,H,L,C) <= high)
 * without altering open, close, or adj_close. Fixes upstream Yahoo Finance vendor rows where
 * open > high, close < low, or low > high.
 */
export function normalizeOhlcBar<T extends OhlcBar>(bar: T): T {
	const vals = [bar.open, bar.high, bar.low, bar.close].filter((v): v is number => v != null);
	if (!vals.length) return bar;
	return {
		...bar,
		high: bar.high != null ? Math.max(...vals) : null,
		low: bar.low != null ? Math.min(...vals) : null,
	};
}

/**
 * Deduplicate bars by trading date (keeping the latest entry per date) and optionally drop
 * upstream market-holiday / non-trading placeholder bars where volume === 0, O === H === L === C,
 * and close is unchanged from the previous trading session.
 */
export function cleanMarketBars<T extends OhlcBar>(bars: T[], opts: { dropFlatZeroVolume?: boolean } = {}): T[] {
	const byDate = new Map<string, T>();
	for (const bar of bars) {
		if (bar.close == null) continue;
		byDate.set(bar.date, normalizeOhlcBar(bar));
	}
	const sorted = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
	if (!opts.dropFlatZeroVolume) return sorted;

	const out: T[] = [];
	for (const bar of sorted) {
		const prev = out.at(-1);
		const isFlat = bar.open != null && bar.open === bar.high && bar.high === bar.low && bar.low === bar.close;
		const isHolidayPlaceholder = bar.volume === 0 && isFlat && prev != null && bar.close === prev.close;
		if (isHolidayPlaceholder) continue;
		out.push(bar);
	}
	return out;
}
