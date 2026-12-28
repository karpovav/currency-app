import { MigrationInterface, QueryRunner } from "typeorm";

export class InitSchema1798422691565 implements MigrationInterface {
    name = 'InitSchema1798422691565'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "currencies" ("code" character varying NOT NULL, "rate" double precision NOT NULL, "baseCurrency" character varying NOT NULL DEFAULT 'USD', "updatedAt" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_9f8d0972aeeb5a2277e40332d29" PRIMARY KEY ("code"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "currencies"`);
    }

}
