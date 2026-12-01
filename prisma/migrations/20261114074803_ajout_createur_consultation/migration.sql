-- AlterTable
ALTER TABLE `consultation` ADD COLUMN `createurId` INTEGER NULL;

-- CreateIndex
CREATE INDEX `Consultation_createurId_idx` ON `Consultation`(`createurId`);

-- AddForeignKey
ALTER TABLE `Consultation` ADD CONSTRAINT `Consultation_createurId_fkey` FOREIGN KEY (`createurId`) REFERENCES `Utilisateur`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;