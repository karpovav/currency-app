import { Controller, Get, Param, Post, Query } from '@nestjs/common';
import { CurrencyService } from './currency.service';
import { Currency } from './entities/currency.entity';
import { ConvertQueryDto } from './dto/convert-query.dto';

@Controller('currencies')
export class CurrencyController {
  constructor(private readonly currencyService: CurrencyService) { }

  @Get()
  getRates(@Query('codes') codes?: string): Promise<Currency[]> {
    return codes
      ? this.currencyService.findByCodes(codes.split(','))
      : this.currencyService.findAll();
  }

  // ВАЖНО: статический маршрут объявлен ДО динамического ':code'
  @Get('convert')
  convert(@Query() query: ConvertQueryDto) {
    return this.currencyService.convert(query.from, query.to, query.amount);
  }

  @Get(':code')
  getOne(@Param('code') code: string): Promise<Currency> {
    return this.currencyService.findOne(code);
  }

  @Post('sync')
  syncRates(): Promise<string> {
    return this.currencyService.syncRates();
  }
}
