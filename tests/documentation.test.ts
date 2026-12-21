import { readFileSync } from "node:fs";

import { expect, test } from "vitest";

import { catalogue } from "@/data/catalogue";
import { getAllModels } from "@/lib/catalogue";
import { getRateCards } from "@/lib/rate-cards";
import { taskTypeSchema } from "@/schemas/catalogue";
import type { RateCard } from "@/types/domain";

const pricing = readFileSync("PRICING_SOURCES.md", "utf8");
const quality = readFileSync("MODEL_TIERS.md", "utf8");

function modelRows(markdown: string) {
  return markdown
    .split(/\r?\n/)
    .filter((line) => line.startsWith("| ["))
    .map((line) =>
      line
        .split("|")
        .slice(1, -1)
        .map((cell) => cell.trim()),
    );
}

function writeCell(writes: "input-rate" | { price: number }[]) {
  return writes === "input-rate"
    ? "Base"
    : writes.map((write) => write.price).join(" / ");
}

function rateCells({ input, output, cache, batch }: RateCard) {
  const standard =
    cache.status === "available"
      ? [input, output, cache.read, writeCell(cache.writes)]
      : [input, output, "—", "—"];
  if (batch.status !== "available") return [...standard, "—", "—", "—", "—"];
  const combined = batch.cache;
  const labels = { unavailable: "—", incompatible: "Blocked", unverified: "Unknown" };
  return [
    ...standard,
    batch.input,
    batch.output,
    ...(typeof combined === "string"
      ? [labels[combined], "—"]
      : [combined.read, writeCell(combined.writes)]),
  ];
}

test("the pricing record matches every card, band, provider reference and snapshot", () => {
  for (const doc of [pricing, quality]) {
    expect(doc).toContain(catalogue.version);
    expect(doc).toContain(catalogue.verifiedOn);
  }
  for (const provider of catalogue.providers) {
    for (const url of [provider.pricingUrl, provider.batchUrl, provider.cacheUrl]) {
      if (url) expect(pricing).toContain(url);
    }
  }
  const expected = getAllModels().flatMap((model) => {
    const p = model.pricing;
    for (const { cache } of getRateCards(p)) {
      if (
        cache.status === "available" &&
        cache.storagePerMillionTokenHours !== undefined
      ) {
        expect(pricing).toContain(
          `${cache.storagePerMillionTokenHours} USD per million stored tokens per hour`,
        );
      }
    }
    const bands =
      p.kind === "flat"
        ? ["All"]
        : p.kind === "time-of-use"
          ? ["Peak", "Off-peak"]
          : ["≤", ">"].map((op) => op + " " + p.thresholdInputTokens / 1000 + "k");
    return getRateCards(p).map((card, index) => [
      `[${model.name}](${model.sources.model})`,
      "`" + model.officialId + "`",
      bands[index],
      ...rateCells(card).map(String),
    ]);
  });
  expect(modelRows(pricing)).toEqual(expected);
});

test("the published quality matrix agrees with all six task ratings", () => {
  const rows = modelRows(quality);
  expect(rows).toHaveLength(catalogue.models.length);
  for (const model of getAllModels()) {
    const row = rows.find(([link]) => link === `[${model.name}](${model.sources.model})`);
    expect(row?.slice(1, 7)).toEqual(
      taskTypeSchema.options.map((task) => model.quality[task][0].toUpperCase()),
    );
    if (model.sources.evidence) expect(quality).toContain(model.sources.evidence);
  }
});
