import { Cron, CronExpression } from '@nestjs/schedule';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { Currency } from './entities/currency.entity';

@Injectable()
export class CurrencyService {
    private readonly logger = new Logger(CurrencyService.name);
    private readonly apiUrl = 'https://open.er-api.com/v6/latest/USD';

    constructor(
        @InjectRepository(Currency)
        private currencyRepository: Repository<Currency>,
        private httpService: HttpService,
    ) { }

    // Метод для получения всех курсов из БД
    async findAll(): Promise<Currency[]> {
        return this.currencyRepository.find();
    }

    // Метод для синхронизации курсов с внешним API
    async syncRates(): Promise<string> {
        try {
            this.logger.log('Начинаем загрузку курсов валют...');

            // 1. Делаем запрос к публичному API
            const response = await firstValueFrom(this.httpService.get(this.apiUrl));
            const rates = response.data.rates; // Объект вида { "EUR": 0.85, "RUB": 75.2, ... }

            // 2. Сохраняем или обновляем данные в БД (upsert)
            const entities = Object.keys(rates).map((code) => {
                return this.currencyRepository.create({
                    code,
                    rate: rates[code],
                    baseCurrency: 'USD',
                });
            });

            // Сохраняем пачкой. Если валюта уже есть (по полю code), она обновится
            await this.currencyRepository.upsert(entities, ['code']);

            this.logger.log(`Успешно обновлено ${entities.length} курсов.`);
            return `Успешно обновлено ${entities.length} курсов.`;
        } catch (error) {
            this.logger.error(
                'Ошибка при загрузке курсов',
                error instanceof Error ? error.stack : String(error),
            );
            throw new Error('Не удалось загрузить курсы валют');
        }
    }

    // Запускаем каждый час (в 0 минут)
    @Cron(CronExpression.EVERY_HOUR)
    async handleCron() {
        this.logger.log('Автоматическая задача: обновление курсов');
        await this.syncRates();
    }

    // Также загрузим курсы при старте приложения, чтобы БД не была пустой
    async onModuleInit() {
        await this.syncRates();
    }

    // Фильтр по списку кодов
    async findByCodes(codes: string[]): Promise<Currency[]> {
        const normalized = codes.map((c) => c.trim().toUpperCase()).filter(Boolean);
        if (normalized.length === 0) return [];

        return this.currencyRepository.find({
            where: { code: In(normalized) },
            order: { code: 'ASC' },
        });
    }

    // Одна валюта или 404
    async findOne(code: string): Promise<Currency> {
        const currency = await this.currencyRepository.findOne({
            where: { code: code.toUpperCase() },
        });
        if (!currency) {
            throw new NotFoundException(`Валюта ${code.toUpperCase()} не найдена`);
        }
        return currency;
    }

    // Кросс-курс: оба курса относительно USD, значит to.rate / from.rate
    async convert(from: string, to: string, amount: number) {
        const [source, target] = await Promise.all([
            this.findOne(from),
            this.findOne(to),
        ]);
        const rate = target.rate / source.rate;

        return {
            from: source.code,
            to: target.code,
            amount,
            rate: +rate.toFixed(6),
            result: +(amount * rate).toFixed(2),
        };
    }
}
