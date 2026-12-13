-- CreateTable
CREATE TABLE `disasters` (
    `disaster_id` VARCHAR(191) NOT NULL,
    `disaster_name` VARCHAR(150) NOT NULL,
    `disaster_type` VARCHAR(50) NOT NULL,
    `description` TEXT NULL,
    `severity` VARCHAR(20) NULL,
    `start_date` DATETIME(3) NOT NULL,
    `end_date` DATETIME(3) NULL,
    `status` ENUM('ACTIVE', 'CLOSED') NOT NULL DEFAULT 'ACTIVE',
    `created_by` VARCHAR(191) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `disasters_status_idx`(`status`),
    INDEX `disasters_created_by_idx`(`created_by`),
    PRIMARY KEY (`disaster_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `affected_areas` (
    `area_id` VARCHAR(191) NOT NULL,
    `disaster_id` VARCHAR(191) NOT NULL,
    `area_name` VARCHAR(150) NOT NULL,
    `district` VARCHAR(100) NULL,
    `state` VARCHAR(100) NULL,
    `latitude` DECIMAL(9, 6) NOT NULL,
    `longitude` DECIMAL(9, 6) NOT NULL,
    `severity` VARCHAR(20) NULL,
    `affected_population` INTEGER NULL,
    `radius_km` DECIMAL(7, 2) NULL,
    `description` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `affected_areas_disaster_id_idx`(`disaster_id`),
    PRIMARY KEY (`area_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `relief_camps` (
    `camp_id` VARCHAR(191) NOT NULL,
    `area_id` VARCHAR(191) NOT NULL,
    `manager_id` VARCHAR(191) NOT NULL,
    `camp_name` VARCHAR(150) NOT NULL,
    `address` TEXT NOT NULL,
    `latitude` DECIMAL(9, 6) NOT NULL,
    `longitude` DECIMAL(9, 6) NOT NULL,
    `capacity` INTEGER NOT NULL,
    `current_occupancy` INTEGER NOT NULL DEFAULT 0,
    `contact_number` VARCHAR(20) NOT NULL,
    `status` ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `relief_camps_area_id_idx`(`area_id`),
    INDEX `relief_camps_manager_id_idx`(`manager_id`),
    INDEX `relief_camps_status_idx`(`status`),
    PRIMARY KEY (`camp_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `disasters` ADD CONSTRAINT `disasters_created_by_fkey` FOREIGN KEY (`created_by`) REFERENCES `users`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `affected_areas` ADD CONSTRAINT `affected_areas_disaster_id_fkey` FOREIGN KEY (`disaster_id`) REFERENCES `disasters`(`disaster_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `relief_camps` ADD CONSTRAINT `relief_camps_area_id_fkey` FOREIGN KEY (`area_id`) REFERENCES `affected_areas`(`area_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `relief_camps` ADD CONSTRAINT `relief_camps_manager_id_fkey` FOREIGN KEY (`manager_id`) REFERENCES `users`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- CHECK constraints (not expressible in the Prisma schema). MySQL 8.0.16+ enforces them.
ALTER TABLE `affected_areas`
  ADD CONSTRAINT `chk_affected_areas_lat` CHECK (`latitude` BETWEEN -90 AND 90),
  ADD CONSTRAINT `chk_affected_areas_lng` CHECK (`longitude` BETWEEN -180 AND 180),
  ADD CONSTRAINT `chk_affected_areas_population` CHECK (`affected_population` IS NULL OR `affected_population` >= 0),
  ADD CONSTRAINT `chk_affected_areas_radius` CHECK (`radius_km` IS NULL OR `radius_km` > 0);

ALTER TABLE `relief_camps`
  ADD CONSTRAINT `chk_relief_camps_lat` CHECK (`latitude` BETWEEN -90 AND 90),
  ADD CONSTRAINT `chk_relief_camps_lng` CHECK (`longitude` BETWEEN -180 AND 180),
  ADD CONSTRAINT `chk_relief_camps_capacity` CHECK (`capacity` > 0),
  ADD CONSTRAINT `chk_relief_camps_occupancy` CHECK (`current_occupancy` >= 0 AND `current_occupancy` <= `capacity`);

ALTER TABLE `disasters`
  ADD CONSTRAINT `chk_disasters_dates` CHECK (`end_date` IS NULL OR `end_date` >= `start_date`);
