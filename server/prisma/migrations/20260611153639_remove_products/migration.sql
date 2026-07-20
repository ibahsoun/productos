/*
  Warnings:

  - You are about to drop the column `productId` on the `Bug` table. All the data in the column will be lost.
  - You are about to drop the column `productIds` on the `Customer` table. All the data in the column will be lost.
  - You are about to drop the column `productId` on the `Document` table. All the data in the column will be lost.
  - You are about to drop the column `productId` on the `Project` table. All the data in the column will be lost.
  - You are about to drop the column `productId` on the `RoadmapItem` table. All the data in the column will be lost.
  - You are about to drop the `Milestone` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Product` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "Bug" DROP CONSTRAINT "Bug_productId_fkey";

-- DropForeignKey
ALTER TABLE "Document" DROP CONSTRAINT "Document_productId_fkey";

-- DropForeignKey
ALTER TABLE "Milestone" DROP CONSTRAINT "Milestone_productId_fkey";

-- DropForeignKey
ALTER TABLE "Product" DROP CONSTRAINT "Product_workspaceId_fkey";

-- DropForeignKey
ALTER TABLE "Project" DROP CONSTRAINT "Project_productId_fkey";

-- DropForeignKey
ALTER TABLE "RoadmapItem" DROP CONSTRAINT "RoadmapItem_productId_fkey";

-- DropIndex
DROP INDEX "Bug_productId_idx";

-- DropIndex
DROP INDEX "Project_productId_idx";

-- DropIndex
DROP INDEX "RoadmapItem_productId_idx";

-- AlterTable
ALTER TABLE "Bug" DROP COLUMN "productId";

-- AlterTable
ALTER TABLE "Customer" DROP COLUMN "productIds";

-- AlterTable
ALTER TABLE "Document" DROP COLUMN "productId";

-- AlterTable
ALTER TABLE "Project" DROP COLUMN "productId";

-- AlterTable
ALTER TABLE "RoadmapItem" DROP COLUMN "productId";

-- DropTable
DROP TABLE "Milestone";

-- DropTable
DROP TABLE "Product";

-- DropEnum
DROP TYPE "ProductStatus";
