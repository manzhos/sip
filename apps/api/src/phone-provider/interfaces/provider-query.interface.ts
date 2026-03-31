export type ProviderName = 'didww' | 'twilio' | string

export type QueryType = 'search' | 'pricing' | 'coverage'

export interface ProviderQuery<TParams = unknown> {
  provider: ProviderName
  params: TParams
}

export interface AggregatedQuery<TParams = unknown> {
  queries: ProviderQuery<TParams>[]
}
