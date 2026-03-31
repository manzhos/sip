import type { PriceItem } from '../entities/price-list.entity'

/** Payload enqueued in BullMQ */
export interface PriceListJobPayload {
  priceListId: string
  filePath: string
  mimeType: string
  originalName: string
  /** Existing prices fetched from DB before enqueue — used for delta comparison in worker */
  existingPrices: ExistingPrice[]
}

export interface ExistingPrice {
  sku: string
  price: number
  currency: string
}

/** Result returned from the worker thread */
export interface WorkerResult {
  items: PriceItem[]
  stats: {
    totalRows: number
    processedRows: number
    skippedRows: number
    durationMs: number
  }
}
