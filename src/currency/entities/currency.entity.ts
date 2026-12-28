import { Entity, PrimaryColumn, Column, UpdateDateColumn } from 'typeorm';

@Entity('currencies')
export class Currency {
    @PrimaryColumn()
    code: string; // Например, 'EUR', 'RUB', 'USD'
    
    @Column('float')
    rate: number; // Курс относительно базовой валюты

    @Column({ default: 'USD' })
    baseCurrency: string; // Базовая валюта (в нашем API это USD)

    @UpdateDateColumn()
    updatedAt: Date; // Дата последнего обновления
}
