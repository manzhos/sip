import type { PhoneNumberType, PhoneCapability } from './normalized-number.dto'

export interface NormalizedCoverage {
  country: string
  countryName?: string
  availableTypes: PhoneNumberType[]
  capabilities: PhoneCapability[]
  regions?: NormalizedRegionCoverage[]
  provider: string
  raw?: unknown
}

export interface NormalizedRegionCoverage {
  region: string
  regionName?: string
  availableTypes: PhoneNumberType[]
}
