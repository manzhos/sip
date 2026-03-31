import type { PhoneNumberType, PhoneCapability } from './normalized-number.dto'

export interface NormalizedPricing {
  country: string
  countryName?: string
  type: PhoneNumberType
  monthlyPrice: number
  setupPrice: number
  perMinuteInbound?: number
  perMinuteOutbound?: number
  perSms?: number
  currency: string
  capabilities: PhoneCapability[]
  provider: string
  raw?: unknown
}
