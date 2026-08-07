import { Body, Controller, Get, Post, Put, Query } from '@nestjs/common';
import {
  HolidayService,
  type HolidayPreferenceResponse,
  type HolidayResponse,
  type SaveHolidayPreferenceResult,
  type SyncHolidayResult,
} from './holiday.service';
import { QueryHolidayDto, SyncHolidayDto } from './dto/holiday.dto';
import { UpdateHolidayPreferenceDto } from './dto/update-holiday-preference.dto';

@Controller('holidays')
export class HolidayController {
  constructor(private readonly holidayService: HolidayService) {}

  @Get('preferences')
  getPreference(): Promise<HolidayPreferenceResponse> {
    return this.holidayService.getPreference();
  }

  @Put('preferences')
  savePreference(
    @Body() dto: UpdateHolidayPreferenceDto,
  ): Promise<SaveHolidayPreferenceResult> {
    return this.holidayService.savePreference(dto);
  }

  @Get()
  findByRange(@Query() query: QueryHolidayDto): Promise<HolidayResponse[]> {
    return this.holidayService.findByRange(
      query.countries,
      query.start,
      query.end,
      query.mode ?? 'workday',
    );
  }

  @Post('sync')
  sync(@Body() dto: SyncHolidayDto): Promise<SyncHolidayResult> {
    return this.holidayService.syncFromDateHolidays(dto.country, dto.year);
  }
}
