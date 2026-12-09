import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanMarketBars, normalizeOhlcBar, roundPrice } from "../shared/market-clean.ts";

test("roundPrice preserves sub-cent crypto prices and standard prices", () => {
	assert.equal(roundPrice(0.0000123456), 0.0000123456);
	assert.equal(roundPrice(0.00000891), 0.00000891);
	assert.equal(roundPrice(0.1452319), 0.145232);
	assert.equal(roundPrice(2340.12346), 2340.1235);
	assert.equal(roundPrice(-37.63), -37.63);
	assert.equal(roundPrice(null), null);
	assert.equal(roundPrice(Number.NaN), null);
});

test("normalizeOhlcBar enforces low <= min(O,H,L,C) <= max(O,H,L,C) <= high without changing O/C/adj_close", () => {
	// TLKM 2007-02-02 upstream Yahoo anomaly: low > high
	const inverted = normalizeOhlcBar({ date: "2007-02-02", open: 1910, high: 1920, low: 1940, close: 1910, adj_close: 900, volume: 96220000 });
	assert.equal(inverted.open, 1910);
	assert.equal(inverted.close, 1910);
	assert.equal(inverted.adj_close, 900);
	assert.equal(inverted.high, 1940);
	assert.equal(inverted.low, 1910);

	// open > high
	const openAbove = normalizeOhlcBar({ date: "2006-03-14", open: 1250, high: 1240, low: 1230, close: 1240, adj_close: 600, volume: 44685000 });
	assert.equal(openAbove.high, 1250);
	assert.equal(openAbove.low, 1230);
	assert.equal(openAbove.open, 1250);
	assert.equal(openAbove.close, 1240);
});

test("cleanMarketBars drops flat zero-volume holiday placeholders but keeps price-moving zero-volume bars", () => {
	const bars = [
		{ date: "2013-04-22", open: 2380, high: 2460, low: 2380, close: 2400, adj_close: 1256, volume: 10 },
		// Flat holiday placeholder (same close, volume=0): should be dropped
		{ date: "2013-04-22b", open: 2400, high: 2400, low: 2400, close: 2400, adj_close: 1256, volume: 0 },
		// Price-moving zero-volume vendor bar (2013-04-23: 2400 -> 2340): should be kept
		{ date: "2013-04-23", open: 2340, high: 2340, low: 2340, close: 2340, adj_close: 1225, volume: 0 },
	];
	const cleaned = cleanMarketBars(bars, { dropFlatZeroVolume: true });
	assert.deepEqual(
		cleaned.map((b) => b.date),
		["2013-04-22", "2013-04-23"],
	);
	// Without dropFlatZeroVolume (e.g. FX / indices), all bars are kept
	const keptAll = cleanMarketBars(bars, { dropFlatZeroVolume: false });
	assert.equal(keptAll.length, 3);
});
