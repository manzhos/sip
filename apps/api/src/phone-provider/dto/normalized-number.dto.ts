export type PhoneNumberType = 'local' | 'mobile' | 'tollfree' | 'national'

export type PhoneCapability = 'voice' | 'sms' | 'mms' | 'fax'

export interface NormalizedPhoneNumber {
  /** E.164 format, e.g. +14155552671 */
  number: string
  /** ISO 3166-1 alpha-2, e.g. "US" */
  country: string
  /** Region / state / city if available */
  region?: string
  city?: string
  type: PhoneNumberType
  monthlyPrice: number
  setupPrice: number
  currency: string
  capabilities: PhoneCapability[]
  provider: string
  /** Raw response from the provider for advanced use */
  raw?: unknown
}
