-- AlterTable
ALTER TABLE `affected_areas` ADD COLUMN `radius_km` DECIMAL(7, 2) NULL;

-- CHECK constraints are not expressible in the Prisma schema. MySQL 8.0.16+ enforces them.
ALTER TABLE `affected_areas`
  ADD CONSTRAINT `chk_affected_areas_radius` CHECK (`radius_km` IS NULL OR `radius_km` > 0);
