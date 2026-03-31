import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { AppController } from './app.controller'
import { AppService } from './app.service'
import { PhoneProviderModule } from './phone-provider/phone-provider.module'
import { PriceListModule } from './price-list/price-list.module'
import { PriceListEntity } from './price-list/entities/price-list.entity'

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/sip',
      entities: [PriceListEntity],
      synchronize: process.env.NODE_ENV !== 'production', // use migrations in prod
    }),
    PhoneProviderModule,
    PriceListModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
