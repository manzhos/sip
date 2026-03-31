import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm'
import { PriceListStatus } from '../enums/price-list-status.enum'

export interface PriceItem {
  sku: string
  name: string
  price: number
  currency: string
  /** Provider / supplier the price came from */
  provider?: string
  /** Normalized price after calculations */
  normalizedPrice?: number
  /** Delta vs existing price in DB, % */
  priceDeltaPct?: number
  meta?: Record<string, unknown>
}

export interface ProcessingStats {
  totalRows: number
  processedRows: number
  skippedRows: number
  durationMs: number
}

@Entity('price_lists')
export class PriceListEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Column()
  originalName: string

  @Column()
  mimeType: string

  /** Absolute path to the uploaded file on disk */
  @Column()
  filePath: string

  @Column({ type: 'enum', enum: PriceListStatus, default: PriceListStatus.PENDING })
  status: PriceListStatus

  /** BullMQ job id for tracking */
  @Column({ nullable: true, type: 'varchar' })
  jobId: string | null

  @Column({ nullable: true, type: 'text' })
  error: string | null

  @Column({ nullable: true, type: 'jsonb' })
  items: PriceItem[] | null

  @Column({ nullable: true, type: 'jsonb' })
  stats: ProcessingStats | null

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date
}
