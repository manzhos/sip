import { Injectable, Logger } from '@nestjs/common'
import type { IPhoneProvider } from '../../interfaces/phone-provider.interface'
import type { NormalizedPhoneNumber, PhoneCapability } from '../../dto/normalized-number.dto'
import type { NormalizedPricing } from '../../dto/normalized-pricing.dto'
import type { NormalizedCoverage } from '../../dto/normalized-coverage.dto'
import type {
  TwilioSearchParams,
  TwilioPricingParams,
  TwilioRawNumber,
  TwilioRawPricingCountry,
  TwilioRawCountry,
} from './twilio.types'

@Injectable()
export class TwilioProvider implements IPhoneProvider {
  readonly name = 'twilio'

  private readonly logger = new Logger(TwilioProvider.name)
  private readonly baseUrl = 'https://api.twilio.com/2010-04-01'
  private readonly pricingUrl = 'https://pricing.twilio.com/v1'

  // TODO: inject via ConfigService
  private readonly accountSid = process.env.TWILIO_ACCOUNT_SID ?? ''
  private readonly authToken = process.env.TWILIO_AUTH_TOKEN ?? ''

  // ─── Search ────────────────────────────────────────────────────────────────

  async searchNumbers(params: unknown): Promise<NormalizedPhoneNumber[]> {
    const p = params as TwilioSearchParams
    const type = p.type ?? 'Local'

    const query = new URLSearchParams({
      PageSize: String(p.pageSize ?? 20),
      ...(p.areaCode ? { AreaCode: String(p.areaCode) } : {}),
      ...(p.contains ? { Contains: p.contains } : {}),
      ...(p.voiceEnabled !== undefined ? { VoiceEnabled: String(p.voiceEnabled) } : {}),
      ...(p.smsEnabled !== undefined ? { SmsEnabled: String(p.smsEnabled) } : {}),
      ...(p.mmsEnabled !== undefined ? { MmsEnabled: String(p.mmsEnabled) } : {}),
    })

    const path = `/Accounts/${this.accountSid}/AvailablePhoneNumbers/${p.countryCode}/${type}.json?${query}`
    const raw = await this.get<{ available_phone_numbers: TwilioRawNumber[] }>(
      this.baseUrl + path,
    )

    return raw.available_phone_numbers.map((item) => this.normalizeNumber(item, p.countryCode))
  }

  // ─── Pricing ───────────────────────────────────────────────────────────────

  async getPricing(params: unknown): Promise<NormalizedPricing[]> {
    const p = params as TwilioPricingParams

    const raw = await this.get<TwilioRawPricingCountry>(
      `${this.pricingUrl}/PhoneNumbers/Countries/${p.countryCode}`,
    )

    return raw.phone_number_prices.map((item) => ({
      country: raw.iso_country,
      countryName: raw.country,
      type: this.mapNumberType(item.number_type),
      monthlyPrice: parseFloat(item.current_price),
      setupPrice: 0,
      currency: raw.price_unit,
      capabilities: ['voice', 'sms', 'mms'],
      provider: this.name,
      raw: item,
    }))
  }

  // ─── Coverage ──────────────────────────────────────────────────────────────

  async getCoverage(params: unknown): Promise<NormalizedCoverage[]> {
    void params

    const raw = await this.get<{ countries: TwilioRawCountry[] }>(
      `${this.pricingUrl}/PhoneNumbers/Countries`,
    )

    return raw.countries.map((item) => ({
      country: item.country_code,
      countryName: item.country,
      availableTypes: ['local', 'mobile', 'tollfree'],
      capabilities: ['voice', 'sms', 'mms'],
      provider: this.name,
      raw: item,
    }))
  }

  // ─── Normalizers ───────────────────────────────────────────────────────────

  private normalizeNumber(raw: TwilioRawNumber, country: string): NormalizedPhoneNumber {
    return {
      number: raw.phone_number,
      country: raw.iso_country ?? country,
      region: raw.region,
      type: 'local',
      monthlyPrice: parseFloat(raw.monthly_price ?? '0'),
      setupPrice: parseFloat(raw.setup_fee ?? '0'),
      currency: raw.currency ?? 'USD',
      capabilities: this.mapCapabilities(raw.capabilities),
      provider: this.name,
      raw,
    }
  }

  private mapCapabilities(caps: TwilioRawNumber['capabilities']): PhoneCapability[] {
    const result: PhoneCapability[] = []
    if (caps.voice) result.push('voice')
    if (caps.SMS) result.push('sms')
    if (caps.MMS) result.push('mms')
    if (caps.fax) result.push('fax')
    return result
  }

  private mapNumberType(type: string): NormalizedPhoneNumber['type'] {
    const map: Record<string, NormalizedPhoneNumber['type']> = {
      local: 'local',
      mobile: 'mobile',
      'toll free': 'tollfree',
      national: 'national',
    }
    return map[type.toLowerCase()] ?? 'local'
  }

  // ─── HTTP ──────────────────────────────────────────────────────────────────

  private async get<T>(url: string): Promise<T> {
    this.logger.debug(`GET ${url}`)

    const credentials = Buffer.from(`${this.accountSid}:${this.authToken}`).toString('base64')

    const res = await fetch(url, {
      headers: {
        Authorization: `Basic ${credentials}`,
        'Content-Type': 'application/json',
      },
    })

    if (!res.ok) {
      throw new Error(`Twilio API error: ${res.status} ${res.statusText}`)
    }

    return res.json() as Promise<T>
  }
}
