-- AlterTable
ALTER TABLE `utilisateur` ADD COLUMN `telephone` VARCHAR(30) NULL;

-- AddForeignKey
ALTER TABLE `CasSanitaire` ADD CONSTRAINT `CasSanitaire_beneficiaireId_fkey` FOREIGN KEY (`beneficiaireId`) REFERENCES `Beneficiaire`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Constante` ADD CONSTRAINT `Constante_beneficiaireId_fkey` FOREIGN KEY (`beneficiaireId`) REFERENCES `Beneficiaire`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Consultation` ADD CONSTRAINT `Consultation_beneficiaireId_fkey` FOREIGN KEY (`beneficiaireId`) REFERENCES `Beneficiaire`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Traitement` ADD CONSTRAINT `Traitement_beneficiaireId_fkey` FOREIGN KEY (`beneficiaireId`) REFERENCES `Beneficiaire`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RendezVous` ADD CONSTRAINT `RendezVous_beneficiaireId_fkey` FOREIGN KEY (`beneficiaireId`) REFERENCES `Beneficiaire`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
