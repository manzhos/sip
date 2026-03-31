import type { NormalizedPhoneNumber } from '../dto/normalized-number.dto'
import type { NormalizedPricing } from '../dto/normalized-pricing.dto'
import type { NormalizedCoverage } from '../dto/normalized-coverage.dto'

export interface IPhoneProvider {
  readonly name: string

  searchNumbers(params: unknown): Promise<NormalizedPhoneNumber[]>
  getPricing(params: unknown): Promise<NormalizedPricing[]>
  getCoverage(params: unknown): Promise<NormalizedCoverage[]>
}
