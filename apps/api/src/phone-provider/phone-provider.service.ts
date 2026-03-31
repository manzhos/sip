import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common'
import type { IPhoneProvider } from './interfaces/phone-provider.interface'
import type { ProviderQuery } from './interfaces/provider-query.interface'
import type { NormalizedPhoneNumber } from './dto/normalized-number.dto'
import type { NormalizedPricing } from './dto/normalized-pricing.dto'
import type { NormalizedCoverage } from './dto/normalized-coverage.dto'
import { PHONE_PROVIDERS } from './providers/provider.token'

export interface ProviderResult<T> {
  provider: string
  data: T[]
  error?: string
}

export interface AggregatedResult<T> {
  results: ProviderResult<T>[]
  /** Flat merged list from all successful providers */
  all: T[]
}

@Injectable()
export class PhoneProviderService {
  private readonly logger = new Logger(PhoneProviderService.name)

  private readonly providerMap: Map<string, IPhoneProvider>

  constructor(@Inject(PHONE_PROVIDERS) providers: IPhoneProvider[]) {
    this.providerMap = new Map(providers.map((p) => [p.name, p]))
    this.logger.log(`Registered providers: ${[...this.providerMap.keys()].join(', ')}`)
  }

  // ─── Search ────────────────────────────────────────────────────────────────

  /**
   * Query a single provider with typed params.
   *
   * @example
   * const numbers = await service.searchNumbers<DidWWSearchParams>({
   *   provider: 'didww',
   *   params: { country_iso: 'US', number_type: 'local' },
   * })
   */
  async searchNumbers<TParams = unknown>(
    query: ProviderQuery<TParams>,
  ): Promise<NormalizedPhoneNumber[]> {
    const provider = this.resolveProvider(query.provider)
    return provider.searchNumbers(query.params)
  }

  /**
   * Query multiple providers simultaneously and return aggregated results.
   *
   * @example
   * const result = await service.searchNumbersMany([
   *   { provider: 'didww', params: { country_iso: 'US', number_type: 'local' } },
   *   { provider: 'twilio', params: { countryCode: 'US' } },
   * ])
   * result.all   // flat normalized list from all providers
   * result.results // per-provider breakdown with errors
   */
  async searchNumbersMany<TParams = unknown>(
    queries: ProviderQuery<TParams>[],
  ): Promise<AggregatedResult<NormalizedPhoneNumber>> {
    return this.runAggregated(queries, (provider, params) => provider.searchNumbers(params))
  }

  // ─── Pricing ───────────────────────────────────────────────────────────────

  async getPricing<TParams = unknown>(
    query: ProviderQuery<TParams>,
  ): Promise<NormalizedPricing[]> {
    const provider = this.resolveProvider(query.provider)
    return provider.getPricing(query.params)
  }

  async getPricingMany<TParams = unknown>(
    queries: ProviderQuery<TParams>[],
  ): Promise<AggregatedResult<NormalizedPricing>> {
    return this.runAggregated(queries, (provider, params) => provider.getPricing(params))
  }

  // ─── Coverage ──────────────────────────────────────────────────────────────

  async getCoverage<TParams = unknown>(
    query: ProviderQuery<TParams>,
  ): Promise<NormalizedCoverage[]> {
    const provider = this.resolveProvider(query.provider)
    return provider.getCoverage(query.params)
  }

  async getCoverageMany<TParams = unknown>(
    queries: ProviderQuery<TParams>[],
  ): Promise<AggregatedResult<NormalizedCoverage>> {
    return this.runAggregated(queries, (provider, params) => provider.getCoverage(params))
  }

  // ─── Helpers ───────────────────────────────────────────────────────────────

  getProviderNames(): string[] {
    return [...this.providerMap.keys()]
  }

  private resolveProvider(name: string): IPhoneProvider {
    const provider = this.providerMap.get(name)
    if (!provider) {
      throw new NotFoundException(
        `Provider "${name}" not found. Available: ${[...this.providerMap.keys()].join(', ')}`,
      )
    }
    return provider
  }

  private async runAggregated<TParams, TResult>(
    queries: ProviderQuery<TParams>[],
    fn: (provider: IPhoneProvider, params: TParams) => Promise<TResult[]>,
  ): Promise<AggregatedResult<TResult>> {
    const settled = await Promise.allSettled(
      queries.map(async (q) => {
        const provider = this.resolveProvider(q.provider)
        const data = await fn(provider, q.params)
        return { provider: q.provider, data }
      }),
    )

    const results: ProviderResult<TResult>[] = settled.map((outcome, i) => {
      if (outcome.status === 'fulfilled') {
        return outcome.value
      }

      const providerName = queries[i]!.provider
      const error = outcome.reason instanceof Error ? outcome.reason.message : String(outcome.reason)
      this.logger.error(`Provider "${providerName}" failed: ${error}`)
      return { provider: providerName, data: [], error }
    })

    const all = results.flatMap((r) => r.data)

    return { results, all }
  }
}
