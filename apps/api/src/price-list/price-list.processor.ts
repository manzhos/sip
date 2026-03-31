import path from 'path'
import { Worker } from 'worker_threads'
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { Worker as BullWorker, type Job } from 'bullmq'
import { PriceListEntity } from './entities/price-list.entity'
import { PriceListStatus } from './enums/price-list-status.enum'
import type { PriceListJobPayload, WorkerResult } from './dto/price-list-job.dto'
import { PRICE_LIST_CONCURRENCY, PRICE_LIST_JOB, PRICE_LIST_QUEUE } from './constants'

@Injectable()
export class PriceListProcessor implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PriceListProcessor.name)
  private bullWorker!: BullWorker

  constructor(
    @InjectRepository(PriceListEntity)
    private readonly repo: Repository<PriceListEntity>,
  ) {}

  onModuleInit(): void {
    this.bullWorker = new BullWorker(
      PRICE_LIST_QUEUE,
      (job) => this.process(job),
      {
        connection: { host: process.env.REDIS_HOST ?? 'localhost', port: 6379 },
        concurrency: PRICE_LIST_CONCURRENCY,
      },
    )

    this.bullWorker.on('failed', (job, err) => {
      this.logger.error(`Job ${job?.id} failed: ${err.message}`)
    })

    this.logger.log(`BullMQ worker started (concurrency: ${PRICE_LIST_CONCURRENCY})`)
  }

  async onModuleDestroy(): Promise<void> {
    await this.bullWorker.close()
  }

  // ── Job handler ────────────────────────────────────────────────────────────

  private async process(job: Job<PriceListJobPayload>): Promise<void> {
    if (job.name !== PRICE_LIST_JOB) return

    const { priceListId } = job.data
    this.logger.log(`Processing job ${job.id} → priceList ${priceListId}`)

    await this.repo.update(priceListId, { status: PriceListStatus.PROCESSING })

    try {
      const result = await this.runInWorkerThread(job.data)

      await this.repo.update(priceListId, {
        status: PriceListStatus.DONE,
        items: result.items as unknown as never,
        stats: result.stats as unknown as never,
        error: null,
      })

      this.logger.log(
        `priceList ${priceListId} done — ${result.stats.processedRows}/${result.stats.totalRows} rows in ${result.stats.durationMs}ms`,
      )
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      await this.repo.update(priceListId, { status: PriceListStatus.FAILED, error: message })
      throw err // re-throw so BullMQ marks job as failed
    }
  }

  // ── Worker Thread ──────────────────────────────────────────────────────────

  private runInWorkerThread(payload: PriceListJobPayload): Promise<WorkerResult> {
    return new Promise((resolve, reject) => {
      const isDev = process.env.NODE_ENV !== 'production'

      /**
       * prod: __dirname = dist/price-list/ → compiled .js exists
       * dev:  __dirname = src/price-list/  → .js doesn't exist, use ts-node to run .ts
       */
      const workerPath = isDev
        ? path.resolve(__dirname, 'worker/price-list.worker.ts')
        : path.resolve(__dirname, 'worker/price-list.worker.js')

      const execArgv = isDev
        ? ['-r', 'ts-node/register', '-r', 'tsconfig-paths/register']
        : []

      const worker = new Worker(workerPath, { workerData: payload, execArgv })

      worker.on('message', (msg: WorkerResult & { error?: string }) => {
        if (msg.error) {
          reject(new Error(msg.error))
        } else {
          resolve(msg)
        }
      })

      worker.on('error', reject)

      worker.on('exit', (code) => {
        if (code !== 0) reject(new Error(`Worker exited with code ${code}`))
      })
    })
  }
}
