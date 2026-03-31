import type { PriceListStatus } from '../enums/price-list-status.enum'
import type { PriceItem, ProcessingStats } from '../entities/price-list.entity'

export interface PriceListStatusDto {
  id: string
  originalName: string
  status: PriceListStatus
  jobId: string | null
  error: string | null
  stats: ProcessingStats | null
  items: PriceItem[] | null
  createdAt: Date
  updatedAt: Date
}
