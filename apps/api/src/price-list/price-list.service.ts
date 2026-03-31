import { mkdir } from 'fs/promises'
import { Injectable, Logger, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { Queue } from 'bullmq'
import type { Multer } from 'multer'
import { PriceListEntity } from './entities/price-list.entity'
import { PriceListStatus } from './enums/price-list-status.enum'
import type { PriceListJobPayload } from './dto/price-list-job.dto'
import type { PriceListStatusDto } from './dto/price-list-status.dto'
import { PRICE_LIST_JOB, PRICE_LIST_QUEUE, UPLOAD_DIR } from './constants'

@Injectable()
export class PriceListService {
  private readonly logger = new Logger(PriceListService.name)
  private readonly queue: Queue<PriceListJobPayload>

  constructor(
    @InjectRepository(PriceListEntity)
    private readonly repo: Repository<PriceListEntity>,
  ) {
    this.queue = new Queue(PRICE_LIST_QUEUE, {
      connection: { host: process.env.REDIS_HOST ?? 'localhost', port: 6379 },
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5_000 },
        removeOnComplete: 100,
        removeOnFail: 200,
      },
    })
  }

  // ── Upload ─────────────────────────────────────────────────────────────────

  async upload(file: Express.Multer.File): Promise<{ id: string }> {
    await mkdir(UPLOAD_DIR, { recursive: true })

    // Create DB record in PENDING state
    const entity = this.repo.create({
      originalName: file.originalname,
      mimeType: file.mimetype,
      filePath: file.path,
      status: PriceListStatus.PENDING,
      jobId: null,
      error: null,
      items: null,
      stats: null,
    })
    await this.repo.save(entity)

    // Fetch existing prices for this batch's skus (for delta comparison)
    const existingPrices = await this.fetchExistingPrices()

    // Enqueue
    const job = await this.queue.add(PRICE_LIST_JOB, {
      priceListId: entity.id,
      filePath: file.path,
      mimeType: file.mimetype,
      originalName: file.originalname,
      existingPrices,
    })

    await this.repo.update(entity.id, { jobId: String(job.id) })

    this.logger.log(`Enqueued priceList ${entity.id} as job ${job.id}`)
    return { id: entity.id }
  }

  // ── Status ─────────────────────────────────────────────────────────────────

  async getStatus(id: string): Promise<PriceListStatusDto> {
    const entity = await this.repo.findOne({ where: { id } })
    if (!entity) throw new NotFoundException(`PriceList ${id} not found`)

    return {
      id: entity.id,
      originalName: entity.originalName,
      status: entity.status,
      jobId: entity.jobId,
      error: entity.error,
      stats: entity.stats,
      items: entity.items,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    }
  }

  async list(): Promise<PriceListStatusDto[]> {
    const entities = await this.repo.find({ order: { createdAt: 'DESC' }, take: 100 })
    return entities.map((e) => ({
      id: e.id,
      originalName: e.originalName,
      status: e.status,
      jobId: e.jobId,
      error: e.error,
      stats: e.stats,
      items: e.items,
      createdAt: e.createdAt,
      updatedAt: e.updatedAt,
    }))
  }

  // ── Internal ───────────────────────────────────────────────────────────────

  /**
   * Fetch current prices from DB to pass into the worker thread for delta calculation.
   * Adjust query to fit your actual price storage schema.
   */
  private async fetchExistingPrices() {
    // Placeholder: query existing processed items across all DONE price lists
    const done = await this.repo.find({
      where: { status: PriceListStatus.DONE },
      select: ['items'],
    })

    const map = new Map<string, { sku: string; price: number; currency: string }>()
    for (const pl of done) {
      for (const item of pl.items ?? []) {
        map.set(item.sku.toLowerCase(), {
          sku: item.sku,
          price: item.normalizedPrice ?? item.price,
          currency: item.currency,
        })
      }
    }

    return [...map.values()]
  }
}
