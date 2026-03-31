import { Injectable, Logger } from '@nestjs/common'
import type { IPhoneProvider } from '../../interfaces/phone-provider.interface'
import type { NormalizedPhoneNumber, PhoneCapability } from '../../dto/normalized-number.dto'
import type { NormalizedPricing } from '../../dto/normalized-pricing.dto'
import type { NormalizedCoverage } from '../../dto/normalized-coverage.dto'
import type {
  DidWWSearchParams,
  DidWWPricingParams,
  DidWWCoverageParams,
  DidWWRawNumber,
  DidWWRawPricing,
  DidWWRawCoverage,
} from './didww.types'

@Injectable()
export class DidWWProvider implements IPhoneProvider {
  readonly name = 'didww'

  private readonly logger = new Logger(DidWWProvider.name)
  private readonly baseUrl = 'https://api.didww.com/v3'

  // TODO: inject via ConfigService
  private readonly apiKey = process.env.DIDWW_API_KEY ?? ''

  // ─── Search ────────────────────────────────────────────────────────────────

  async searchNumbers(params: unknown): Promise<NormalizedPhoneNumber[]> {
    const p = params as DidWWSearchParams

    const query = new URLSearchParams({
      'filter[country_iso]': p.country_iso,
      'filter[number_type]': p.number_type,
      ...(p.area_code ? { 'filter[area_code]': p.area_code } : {}),
      ...(p.number_pattern ? { 'filter[number_pattern]': p.number_pattern } : {}),
      'page[size]': String(p.page_size ?? 10),
    })

    const raw = await this.get<{ data: DidWWRawNumber[] }>(`/available_dids?${query}`)
    return raw.data.map((item) => this.normalizeNumber(item))
  }

  // ─── Pricing ───────────────────────────────────────────────────────────────

  async getPricing(params: unknown): Promise<NormalizedPricing[]> {
    const p = params as DidWWPricingParams

    const query = new URLSearchParams({
      'filter[country_iso]': p.country_iso,
      ...(p.number_type ? { 'filter[number_type]': p.number_type } : {}),
    })

    const raw = await this.get<{ data: DidWWRawPricing[] }>(`/did_groups?${query}`)
    return raw.data.map((item) => this.normalizePricing(item))
  }

  // ─── Coverage ──────────────────────────────────────────────────────────────

  async getCoverage(params: unknown): Promise<NormalizedCoverage[]> {
    const p = params as DidWWCoverageParams

    const query = p.country_iso
      ? new URLSearchParams({ 'filter[country_iso]': p.country_iso })
      : new URLSearchParams()

    const raw = await this.get<{ data: DidWWRawCoverage[] }>(`/countries?${query}`)
    return raw.data.map((item) => this.normalizeCoverage(item))
  }

  // ─── Normalizers ───────────────────────────────────────────────────────────

  private normalizeNumber(raw: DidWWRawNumber): NormalizedPhoneNumber {
    return {
      number: raw.number,
      country: raw.country_iso,
      city: raw.city,
      type: raw.number_type === 'toll_free' ? 'tollfree' : raw.number_type,
      monthlyPrice: parseFloat(raw.monthly_price),
      setupPrice: parseFloat(raw.setup_price),
      currency: raw.currency,
      capabilities: this.mapFeatures(raw.features),
      provider: this.name,
      raw,
    }
  }

  private normalizePricing(raw: DidWWRawPricing): NormalizedPricing {
    return {
      country: raw.country_iso,
      type: raw.number_type === 'toll_free' ? 'tollfree' : raw.number_type,
      monthlyPrice: parseFloat(raw.monthly_price),
      setupPrice: parseFloat(raw.setup_price),
      currency: raw.currency,
      capabilities: this.mapFeatures(raw.features),
      provider: this.name,
      raw,
    }
  }

  private normalizeCoverage(raw: DidWWRawCoverage): NormalizedCoverage {
    return {
      country: raw.country_iso,
      countryName: raw.country_name,
      availableTypes: raw.number_types.map((t) => (t === 'toll_free' ? 'tollfree' : t)),
      capabilities: ['voice', 'sms'],
      regions: raw.regions?.map((r) => ({
        region: r.region_code,
        regionName: r.region_name,
        availableTypes: r.number_types.map((t) => (t === 'toll_free' ? 'tollfree' : t)),
      })),
      provider: this.name,
      raw,
    }
  }

  private mapFeatures(features: DidWWRawNumber['features']): PhoneCapability[] {
    const caps: PhoneCapability[] = []
    if (features.voice) caps.push('voice')
    if (features.sms) caps.push('sms')
    if (features.fax) caps.push('fax')
    return caps
  }

  // ─── HTTP ──────────────────────────────────────────────────────────────────

  private async get<T>(path: string): Promise<T> {
    const url = `${this.baseUrl}${path}`
    this.logger.debug(`GET ${url}`)

    const res = await fetch(url, {
      headers: {
        Authorization: `Token token=${this.apiKey}`,
        'Content-Type': 'application/vnd.api+json',
      },
    })

    if (!res.ok) {
      throw new Error(`DidWW API error: ${res.status} ${res.statusText}`)
    }

    return res.json() as Promise<T>
  }
}
