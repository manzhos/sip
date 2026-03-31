// ─── Search ──────────────────────────────────────────────────────────────────

export type TwilioNumberType = 'Local' | 'Mobile' | 'TollFree'

export interface TwilioSearchParams {
  countryCode: string
  type?: TwilioNumberType
  /** Filter by area code */
  areaCode?: number
  /** Pattern to match */
  contains?: string
  /** Max results (default 20, max 20) */
  pageSize?: number
  /** Filter voice-capable numbers */
  voiceEnabled?: boolean
  /** Filter SMS-capable numbers */
  smsEnabled?: boolean
  mmsEnabled?: boolean
}

// ─── Pricing ─────────────────────────────────────────────────────────────────

export interface TwilioPricingParams {
  countryCode: string
}

// ─── Coverage ────────────────────────────────────────────────────────────────

// Twilio uses country list endpoint, no extra params needed
export type TwilioCoverageParams = Record<string, never>

// ─── Raw API response shapes ──────────────────────────────────────────────────

export interface TwilioRawNumber {
  friendly_name: string
  phone_number: string
  region: string
  iso_country: string
  capabilities: {
    voice: boolean
    SMS: boolean
    MMS: boolean
    fax: boolean
  }
  beta: boolean
  // Twilio doesn't return price in available-numbers endpoint;
  // price comes from the pricing API
  monthly_price?: string
  setup_fee?: string
  currency?: string
}

export interface TwilioRawPricingNumber {
  number_type: string
  base_price: string
  current_price: string
  currency?: string
}

export interface TwilioRawPricingCountry {
  country: string
  iso_country: string
  phone_number_prices: TwilioRawPricingNumber[]
  price_unit: string
  url: string
}

export interface TwilioRawCountry {
  country_code: string
  country: string
  uri: string
}
