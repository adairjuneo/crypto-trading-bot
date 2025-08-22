/*
  Warnings:

  - You are about to alter the column `price` on the `prices` table. The data in that column could be lost. The data in that column will be cast from `DoublePrecision` to `Decimal(65,30)`.
  - A unique constraint covering the columns `[symbol,ts]` on the table `prices` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `ts` to the `prices` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "public"."prices" ADD COLUMN     "ts" BIGINT NOT NULL,
ALTER COLUMN "price" SET DATA TYPE DECIMAL(65,30);

-- CreateIndex
CREATE INDEX "prices_symbol_ts_idx" ON "public"."prices"("symbol", "ts");

-- CreateIndex
CREATE UNIQUE INDEX "prices_symbol_ts_key" ON "public"."prices"("symbol", "ts");
