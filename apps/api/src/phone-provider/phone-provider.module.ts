import { Module } from '@nestjs/common'
import { PhoneProviderService } from './phone-provider.service'
import { PhoneProviderController } from './phone-provider.controller'
import { DidWWProvider } from './providers/didww/didww.provider'
import { TwilioProvider } from './providers/twilio/twilio.provider'
import { PHONE_PROVIDERS } from './providers/provider.token'

@Module({
  controllers: [PhoneProviderController],
  providers: [
    DidWWProvider,
    TwilioProvider,
    {
      provide: PHONE_PROVIDERS,
      useFactory: (...providers) => providers,
      inject: [DidWWProvider, TwilioProvider],
    },
    PhoneProviderService,
  ],
  exports: [PhoneProviderService],
})
export class PhoneProviderModule {}
