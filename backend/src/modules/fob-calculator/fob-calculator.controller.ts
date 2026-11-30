import { Body, Controller, Post } from '@nestjs/common';
import { SearchFobLocalCostDto } from './dto/search-fob-local-cost.dto';
import { FobLocalCostService } from './fob-calculator.service';
import type { FobLocalCostSearchResult } from './fob-calculator.types';

@Controller('fob-local-costs')
export class FobLocalCostController {
  constructor(private readonly fobLocalCostService: FobLocalCostService) {}

  @Post('search')
  search(@Body() dto: SearchFobLocalCostDto): Promise<FobLocalCostSearchResult> {
    return this.fobLocalCostService.search(dto);
  }
}
