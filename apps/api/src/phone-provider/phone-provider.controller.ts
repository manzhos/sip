import { Body, Controller, Get, Post, Query } from '@nestjs/common'
import { PhoneProviderService } from './phone-provider.service'
import type { ProviderQuery } from './interfaces/provider-query.interface'

@Controller('phone-providers')
export class PhoneProviderController {
  constructor(private readonly phoneProviderService: PhoneProviderService) {}

  @Get()
  getProviders() {
    return { providers: this.phoneProviderService.getProviderNames() }
  }

  /**
   * Search numbers from a single provider.
   * POST /phone-providers/search
   * Body: { provider: 'didww', params: { country_iso: 'US', number_type: 'local' } }
   */
  @Post('search')
  searchNumbers(@Body() query: ProviderQuery) {
    return this.phoneProviderService.searchNumbers(query)
  }

  /**
   * Search numbers from multiple providers simultaneously.
   * POST /phone-providers/search/many
   * Body: [{ provider: 'didww', params: {...} }, { provider: 'twilio', params: {...} }]
   */
  @Post('search/many')
  searchNumbersMany(@Body() queries: ProviderQuery[]) {
    return this.phoneProviderService.searchNumbersMany(queries)
  }

  /**
   * Get pricing from a single provider.
   * POST /phone-providers/pricing
   */
  @Post('pricing')
  getPricing(@Body() query: ProviderQuery) {
    return this.phoneProviderService.getPricing(query)
  }

  /**
   * Get pricing from multiple providers.
   * POST /phone-providers/pricing/many
   */
  @Post('pricing/many')
  getPricingMany(@Body() queries: ProviderQuery[]) {
    return this.phoneProviderService.getPricingMany(queries)
  }

  /**
   * Get coverage from a single provider.
   * POST /phone-providers/coverage
   */
  @Post('coverage')
  getCoverage(@Body() query: ProviderQuery) {
    return this.phoneProviderService.getCoverage(query)
  }

  /**
   * Get coverage from multiple providers.
   * POST /phone-providers/coverage/many
   */
  @Post('coverage/many')
  getCoverageMany(@Body() queries: ProviderQuery[]) {
    return this.phoneProviderService.getCoverageMany(queries)
  }
}
