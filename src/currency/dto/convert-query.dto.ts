import { Type } from 'class-transformer';
import { IsNumber, IsOptional, IsString, Length, Min } from 'class-validator';

export class ConvertQueryDto {
    @IsString()
    @Length(3, 3, { message: 'Код валюты — 3 буквы, например EUR' })
    from: string;

    @IsString()
    @Length(3, 3, { message: 'Код валюты — 3 буквы, например RUB' })
    to: string;

    @IsOptional()
    @Type(() => Number) // query-параметры приходят строками — приводим к числу
    @IsNumber({}, { message: 'amount должен быть числом' })
    @Min(0)
    amount: number = 1;
}
