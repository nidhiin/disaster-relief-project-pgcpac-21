-- CreateTable
CREATE TABLE `resources` (
    `resource_id` VARCHAR(191) NOT NULL,
    `resource_name` VARCHAR(100) NOT NULL,
    `category` VARCHAR(50) NOT NULL,
    `unit` VARCHAR(30) NOT NULL,
    `description` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `resources_resource_name_unit_key`(`resource_name`, `unit`),
    PRIMARY KEY (`resource_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `camp_inventory` (
    `inventory_id` VARCHAR(191) NOT NULL,
    `camp_id` VARCHAR(191) NOT NULL,
    `resource_id` VARCHAR(191) NOT NULL,
    `available_quantity` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `minimum_quantity` DECIMAL(12, 2) NOT NULL DEFAULT 0,
    `last_updated` DATETIME(3) NOT NULL,

    INDEX `camp_inventory_resource_id_idx`(`resource_id`),
    UNIQUE INDEX `camp_inventory_camp_id_resource_id_key`(`camp_id`, `resource_id`),
    PRIMARY KEY (`inventory_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `resource_distributions` (
    `distribution_id` VARCHAR(191) NOT NULL,
    `camp_id` VARCHAR(191) NOT NULL,
    `resource_id` VARCHAR(191) NOT NULL,
    `distributed_by` VARCHAR(191) NOT NULL,
    `quantity` DECIMAL(12, 2) NOT NULL,
    `distributed_to` VARCHAR(150) NOT NULL,
    `distribution_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `remarks` TEXT NULL,

    INDEX `resource_distributions_camp_id_idx`(`camp_id`),
    INDEX `resource_distributions_resource_id_idx`(`resource_id`),
    INDEX `resource_distributions_distributed_by_idx`(`distributed_by`),
    INDEX `resource_distributions_distribution_date_idx`(`distribution_date`),
    PRIMARY KEY (`distribution_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `resource_movements` (
    `movement_id` VARCHAR(191) NOT NULL,
    `resource_id` VARCHAR(191) NOT NULL,
    `source_camp_id` VARCHAR(191) NULL,
    `destination_camp_id` VARCHAR(191) NULL,
    `movement_type` ENUM('RECEIPT', 'TRANSFER') NOT NULL,
    `quantity` DECIMAL(12, 2) NOT NULL,
    `performed_by` VARCHAR(191) NOT NULL,
    `movement_date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `remarks` TEXT NULL,

    INDEX `resource_movements_resource_id_idx`(`resource_id`),
    INDEX `resource_movements_source_camp_id_idx`(`source_camp_id`),
    INDEX `resource_movements_destination_camp_id_idx`(`destination_camp_id`),
    INDEX `resource_movements_performed_by_idx`(`performed_by`),
    INDEX `resource_movements_movement_date_idx`(`movement_date`),
    PRIMARY KEY (`movement_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sos_requests` (
    `sos_id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `disaster_id` VARCHAR(191) NULL,
    `emergency_type` ENUM('TRAPPED', 'MEDICAL', 'FOOD_WATER', 'SHELTER', 'OTHER') NOT NULL,
    `description` TEXT NOT NULL,
    `address` TEXT NULL,
    `latitude` DECIMAL(9, 6) NOT NULL,
    `longitude` DECIMAL(9, 6) NOT NULL,
    `people_affected` INTEGER NOT NULL DEFAULT 1,
    `priority_score` INTEGER NOT NULL DEFAULT 0,
    `priority` ENUM('CRITICAL', 'HIGH', 'MEDIUM', 'LOW') NOT NULL DEFAULT 'LOW',
    `status` ENUM('PENDING', 'VERIFIED', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `resolved_at` DATETIME(3) NULL,

    INDEX `sos_requests_user_id_idx`(`user_id`),
    INDEX `sos_requests_disaster_id_idx`(`disaster_id`),
    INDEX `sos_requests_status_idx`(`status`),
    INDEX `sos_requests_priority_idx`(`priority`),
    INDEX `sos_requests_created_at_idx`(`created_at`),
    PRIMARY KEY (`sos_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sos_status_history` (
    `history_id` VARCHAR(191) NOT NULL,
    `sos_id` VARCHAR(191) NOT NULL,
    `old_status` ENUM('PENDING', 'VERIFIED', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'REJECTED') NULL,
    `new_status` ENUM('PENDING', 'VERIFIED', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'REJECTED') NOT NULL,
    `updated_by` VARCHAR(191) NOT NULL,
    `remarks` TEXT NULL,
    `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `sos_status_history_sos_id_updated_at_idx`(`sos_id`, `updated_at`),
    INDEX `sos_status_history_updated_by_idx`(`updated_by`),
    PRIMARY KEY (`history_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `volunteer_profiles` (
    `volunteer_id` VARCHAR(191) NOT NULL,
    `user_id` VARCHAR(191) NOT NULL,
    `skills` TEXT NULL,
    `experience` VARCHAR(255) NULL,
    `availability` ENUM('AVAILABLE', 'UNAVAILABLE') NOT NULL DEFAULT 'AVAILABLE',
    `verification_status` ENUM('PENDING', 'VERIFIED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
    `latitude` DECIMAL(9, 6) NULL,
    `longitude` DECIMAL(9, 6) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `volunteer_profiles_user_id_key`(`user_id`),
    INDEX `volunteer_profiles_availability_idx`(`availability`),
    INDEX `volunteer_profiles_verification_status_idx`(`verification_status`),
    PRIMARY KEY (`volunteer_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `volunteer_assignments` (
    `assignment_id` VARCHAR(191) NOT NULL,
    `sos_id` VARCHAR(191) NOT NULL,
    `volunteer_id` VARCHAR(191) NOT NULL,
    `assigned_by` VARCHAR(191) NOT NULL,
    `task_description` TEXT NULL,
    `assigned_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `assignment_status` ENUM('ASSIGNED', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED') NOT NULL DEFAULT 'ASSIGNED',
    `completion_time` DATETIME(3) NULL,
    `remarks` TEXT NULL,
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `volunteer_assignments_sos_id_idx`(`sos_id`),
    INDEX `volunteer_assignments_volunteer_id_assignment_status_idx`(`volunteer_id`, `assignment_status`),
    INDEX `volunteer_assignments_assigned_by_idx`(`assigned_by`),
    PRIMARY KEY (`assignment_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `camp_inventory` ADD CONSTRAINT `camp_inventory_camp_id_fkey` FOREIGN KEY (`camp_id`) REFERENCES `relief_camps`(`camp_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `camp_inventory` ADD CONSTRAINT `camp_inventory_resource_id_fkey` FOREIGN KEY (`resource_id`) REFERENCES `resources`(`resource_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `resource_distributions` ADD CONSTRAINT `resource_distributions_camp_id_fkey` FOREIGN KEY (`camp_id`) REFERENCES `relief_camps`(`camp_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `resource_distributions` ADD CONSTRAINT `resource_distributions_resource_id_fkey` FOREIGN KEY (`resource_id`) REFERENCES `resources`(`resource_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `resource_distributions` ADD CONSTRAINT `resource_distributions_distributed_by_fkey` FOREIGN KEY (`distributed_by`) REFERENCES `users`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `resource_movements` ADD CONSTRAINT `resource_movements_resource_id_fkey` FOREIGN KEY (`resource_id`) REFERENCES `resources`(`resource_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `resource_movements` ADD CONSTRAINT `resource_movements_source_camp_id_fkey` FOREIGN KEY (`source_camp_id`) REFERENCES `relief_camps`(`camp_id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `resource_movements` ADD CONSTRAINT `resource_movements_destination_camp_id_fkey` FOREIGN KEY (`destination_camp_id`) REFERENCES `relief_camps`(`camp_id`) ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE `resource_movements` ADD CONSTRAINT `resource_movements_performed_by_fkey` FOREIGN KEY (`performed_by`) REFERENCES `users`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sos_requests` ADD CONSTRAINT `sos_requests_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sos_requests` ADD CONSTRAINT `sos_requests_disaster_id_fkey` FOREIGN KEY (`disaster_id`) REFERENCES `disasters`(`disaster_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sos_status_history` ADD CONSTRAINT `sos_status_history_sos_id_fkey` FOREIGN KEY (`sos_id`) REFERENCES `sos_requests`(`sos_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `sos_status_history` ADD CONSTRAINT `sos_status_history_updated_by_fkey` FOREIGN KEY (`updated_by`) REFERENCES `users`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `volunteer_profiles` ADD CONSTRAINT `volunteer_profiles_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `volunteer_assignments` ADD CONSTRAINT `volunteer_assignments_sos_id_fkey` FOREIGN KEY (`sos_id`) REFERENCES `sos_requests`(`sos_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `volunteer_assignments` ADD CONSTRAINT `volunteer_assignments_volunteer_id_fkey` FOREIGN KEY (`volunteer_id`) REFERENCES `volunteer_profiles`(`volunteer_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `volunteer_assignments` ADD CONSTRAINT `volunteer_assignments_assigned_by_fkey` FOREIGN KEY (`assigned_by`) REFERENCES `users`(`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- CHECK constraints (not expressible in the Prisma schema). MySQL 8.0.16+ enforces them.
ALTER TABLE `camp_inventory`
  ADD CONSTRAINT `chk_camp_inventory_available` CHECK (`available_quantity` >= 0),
  ADD CONSTRAINT `chk_camp_inventory_minimum` CHECK (`minimum_quantity` >= 0);

ALTER TABLE `resource_distributions`
  ADD CONSTRAINT `chk_resource_distributions_qty` CHECK (`quantity` > 0);

-- A receipt has no source camp; a transfer has two different camps.
ALTER TABLE `resource_movements`
  ADD CONSTRAINT `chk_resource_movements_qty` CHECK (`quantity` > 0),
  ADD CONSTRAINT `chk_resource_movements_camps` CHECK (
    `destination_camp_id` IS NOT NULL AND (
      (`movement_type` = 'RECEIPT' AND `source_camp_id` IS NULL) OR
      (`movement_type` = 'TRANSFER' AND `source_camp_id` IS NOT NULL AND `source_camp_id` <> `destination_camp_id`)
    )
  );

ALTER TABLE `sos_requests`
  ADD CONSTRAINT `chk_sos_requests_lat` CHECK (`latitude` BETWEEN -90 AND 90),
  ADD CONSTRAINT `chk_sos_requests_lng` CHECK (`longitude` BETWEEN -180 AND 180),
  ADD CONSTRAINT `chk_sos_requests_people` CHECK (`people_affected` >= 1),
  ADD CONSTRAINT `chk_sos_requests_score` CHECK (`priority_score` BETWEEN 0 AND 100);

ALTER TABLE `volunteer_profiles`
  ADD CONSTRAINT `chk_volunteer_profiles_lat` CHECK (`latitude` IS NULL OR `latitude` BETWEEN -90 AND 90),
  ADD CONSTRAINT `chk_volunteer_profiles_lng` CHECK (`longitude` IS NULL OR `longitude` BETWEEN -180 AND 180);
