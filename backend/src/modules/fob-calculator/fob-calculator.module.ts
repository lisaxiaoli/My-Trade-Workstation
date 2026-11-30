import { Module } from '@nestjs/common';
import { FobLocalCostController } from './fob-calculator.controller';
import { FobLocalCostService } from './fob-calculator.service';

@Module({
  controllers: [FobLocalCostController],
  providers: [FobLocalCostService],
})
export class FobLocalCostModule {}
