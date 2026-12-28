import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HttpModule } from '@nestjs/axios';
import { ScheduleModule } from '@nestjs/schedule';
import { CurrencyModule } from './currency/currency.module';

@Module({
  imports: [
    // Подключаем .env
    ConfigModule.forRoot({ isGlobal: true }),

    // Подключаем PostgreSQL
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DB_HOST'),
        port: +configService.get('DB_PORT'),
        username: configService.get('DB_USERNAME'),
        password: configService.get('DB_PASSWORD'),
        database: configService.get('DB_NAME'),
        autoLoadEntities: true, // Автоматически подгружать сущности
        synchronize: false, // схемой управляют только миграции
      }),
    }),

    // Глобальный HTTP модуль
    HttpModule.register({
      timeout: 5000,
      maxRedirects: 5,
    }),

    // Модуль для Cron-задач
    ScheduleModule.forRoot(),

    // Наш модуль валют
    CurrencyModule,
  ],
})
export class AppModule { }
