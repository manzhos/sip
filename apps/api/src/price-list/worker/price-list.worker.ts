/**
 * This file runs inside a Node.js Worker Thread — no NestJS DI, no HTTP context.
 * Receives PriceListJobPayload via workerData, posts WorkerResult back via parentPort.
 */
import { workerData, parentPort } from 'worker_threads'
import type { PriceListJobPayload, WorkerResult, ExistingPrice } from '../dto/price-list-job.dto'
import type { PriceItem } from '../entities/price-list.entity'
import type { RawRow } from '../parsers/parser.interface'
import { createParser } from '../parsers/parser.factory'

async function run(): Promise<void> {
  const payload = workerData as PriceListJobPayload
  const start = Date.now()

  // ── 1. Parse file ──────────────────────────────────────────────────────────
  const parser = createParser(payload.mimeType, payload.originalName)
  const rows = await parser.parse(payload.filePath)

  // ── 2. Build existing-price lookup map ────────────────────────────────────
  const existingMap = new Map<string, ExistingPrice>(
    payload.existingPrices.map((p) => [p.sku.toLowerCase(), p]),
  )

  // ── 3. Normalize + compute each row (CPU-heavy) ───────────────────────────
  let processedRows = 0
  let skippedRows = 0
  const items: PriceItem[] = []

  for (const row of rows) {
    const item = extractPriceItem(row)
    if (!item) {
      skippedRows++
      continue
    }

    // Normalize price (example: convert to base currency, apply markup rules)
    item.normalizedPrice = normalizePriceCpu(item.price, item.currency)

    // Compare with existing price in DB
    const existing = existingMap.get(item.sku.toLowerCase())
    if (existing) {
      item.priceDeltaPct = computeDeltaPct(existing.price, item.normalizedPrice)
    }

    items.push(item)
    processedRows++
  }

  const result: WorkerResult = {
    items,
    stats: {
      totalRows: rows.length,
      processedRows,
      skippedRows,
      durationMs: Date.now() - start,
    },
  }

  parentPort!.postMessage(result)
}

// ── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Try to map a raw parsed row to a PriceItem.
 * Supports various column naming conventions across providers.
 */
function extractPriceItem(row: RawRow): PriceItem | null {
  const sku = String(
    row['sku'] ?? row['SKU'] ?? row['article'] ?? row['id'] ?? row['code'] ?? '',
  ).trim()

  const name = String(
    row['name'] ?? row['Name'] ?? row['description'] ?? row['product'] ?? '',
  ).trim()

  const rawPrice =
    row['price'] ?? row['Price'] ?? row['unit_price'] ?? row['cost'] ?? row['amount']

  const price = parseFloat(String(rawPrice ?? '').replace(/[^0-9.-]/g, ''))

  if (!sku || isNaN(price)) return null

  const currency = String(
    row['currency'] ?? row['Currency'] ?? row['cur'] ?? 'USD',
  )
    .trim()
    .toUpperCase()

  const provider = String(row['provider'] ?? row['supplier'] ?? row['vendor'] ?? '').trim()

  return {
    sku,
    name,
    price,
    currency,
    provider: provider || undefined,
    meta: extractMeta(row),
  }
}

/** Pull all unrecognized fields into meta */
function extractMeta(row: RawRow): Record<string, unknown> {
  const known = new Set(['sku', 'SKU', 'article', 'id', 'code', 'name', 'Name', 'description',
    'product', 'price', 'Price', 'unit_price', 'cost', 'amount', 'currency', 'Currency',
    'cur', 'provider', 'supplier', 'vendor'])

  return Object.fromEntries(
    Object.entries(row).filter(([k]) => !known.has(k)),
  )
}

/**
 * CPU-heavy normalization: convert prices to a base currency (USD),
 * apply tiered markup rules.
 *
 * TODO: replace stub with real FX rates + business rules
 */
function normalizePriceCpu(price: number, currency: string): number {
  const FX: Record<string, number> = { USD: 1, EUR: 1.08, GBP: 1.27, RUB: 0.011 }
  const rate = FX[currency] ?? 1
  const usd = price * rate

  // Tiered markup (simulate CPU work)
  let markup = 0
  for (let i = 0; i < 10_000; i++) {
    markup = usd < 10 ? 0.4 : usd < 50 ? 0.3 : usd < 200 ? 0.2 : 0.15
  }

  return Math.round(usd * (1 + markup) * 100) / 100
}

function computeDeltaPct(oldPrice: number, newPrice: number): number {
  if (oldPrice === 0) return 0
  return Math.round(((newPrice - oldPrice) / oldPrice) * 10000) / 100
}

run().catch((err: unknown) => {
  parentPort!.postMessage({ error: err instanceof Error ? err.message : String(err) })
})
