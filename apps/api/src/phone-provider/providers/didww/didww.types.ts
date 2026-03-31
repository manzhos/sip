// ─── Search ──────────────────────────────────────────────────────────────────

export type DidWWNumberType = 'local' | 'mobile' | 'national' | 'toll_free'

export interface DidWWSearchParams {
  country_iso: string
  number_type: DidWWNumberType
  /** Filter by area code / city */
  area_code?: string
  /** Pattern to match, e.g. "415" */
  number_pattern?: string
  /** Max results (default 10) */
  page_size?: number
}

// ─── Pricing ─────────────────────────────────────────────────────────────────

export interface DidWWPricingParams {
  country_iso: string
  number_type?: DidWWNumberType
}

// ─── Coverage ────────────────────────────────────────────────────────────────

export interface DidWWCoverageParams {
  country_iso?: string
}

// ─── Raw API response shapes ──────────────────────────────────────────────────

export interface DidWWRawNumber {
  id: string
  number: string
  country_iso: string
  number_type: DidWWNumberType
  area_code?: string
  city?: string
  setup_price: string
  monthly_price: string
  currency: string
  features: { sms?: boolean; voice?: boolean; fax?: boolean }
}

export interface DidWWRawPricing {
  country_iso: string
  number_type: DidWWNumberType
  monthly_price: string
  setup_price: string
  currency: string
  features: { sms?: boolean; voice?: boolean; fax?: boolean }
}

export interface DidWWRawCoverage {
  country_iso: string
  country_name: string
  number_types: DidWWNumberType[]
  regions?: { region_code: string; region_name: string; number_types: DidWWNumberType[] }[]
}
