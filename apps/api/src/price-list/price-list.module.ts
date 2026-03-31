import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { PriceListEntity } from './entities/price-list.entity'
import { PriceListService } from './price-list.service'
import { PriceListController } from './price-list.controller'
import { PriceListProcessor } from './price-list.processor'

@Module({
  imports: [TypeOrmModule.forFeature([PriceListEntity])],
  controllers: [PriceListController],
  providers: [PriceListService, PriceListProcessor],
})
export class PriceListModule {}
