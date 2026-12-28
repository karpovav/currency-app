import { MigrationInterface, QueryRunner } from "typeorm";

export class AddCurrencyName1798422853689 implements MigrationInterface {
    name = 'AddCurrencyName1798422853689'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "currencies" ADD "name" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "currencies" DROP COLUMN "name"`);
    }

}
