-- AlterTable
ALTER TABLE `beneficiaire` ADD COLUMN `createurId` INTEGER NULL;

-- AlterTable
ALTER TABLE `constante` ADD COLUMN `createurId` INTEGER NULL;

-- AlterTable
ALTER TABLE `rendezvous` ADD COLUMN `createurId` INTEGER NULL;

-- AlterTable
ALTER TABLE `traitement` ADD COLUMN `createurId` INTEGER NULL;

-- CreateIndex
CREATE INDEX `Beneficiaire_createurId_idx` ON `Beneficiaire`(`createurId`);

-- CreateIndex
CREATE INDEX `Constante_createurId_idx` ON `Constante`(`createurId`);

-- CreateIndex
CREATE INDEX `RendezVous_createurId_idx` ON `RendezVous`(`createurId`);

-- CreateIndex
CREATE INDEX `Traitement_createurId_idx` ON `Traitement`(`createurId`);

-- AddForeignKey
ALTER TABLE `Beneficiaire` ADD CONSTRAINT `Beneficiaire_createurId_fkey` FOREIGN KEY (`createurId`) REFERENCES `Utilisateur`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Constante` ADD CONSTRAINT `Constante_createurId_fkey` FOREIGN KEY (`createurId`) REFERENCES `Utilisateur`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Traitement` ADD CONSTRAINT `Traitement_createurId_fkey` FOREIGN KEY (`createurId`) REFERENCES `Utilisateur`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RendezVous` ADD CONSTRAINT `RendezVous_createurId_fkey` FOREIGN KEY (`createurId`) REFERENCES `Utilisateur`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;