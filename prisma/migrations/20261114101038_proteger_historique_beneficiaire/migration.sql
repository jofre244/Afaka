-- DropForeignKey
ALTER TABLE `cassanitaire` DROP FOREIGN KEY `CasSanitaire_beneficiaireId_fkey`;

-- DropForeignKey
ALTER TABLE `constante` DROP FOREIGN KEY `Constante_beneficiaireId_fkey`;

-- DropForeignKey
ALTER TABLE `consultation` DROP FOREIGN KEY `Consultation_beneficiaireId_fkey`;

-- DropForeignKey
ALTER TABLE `rendezvous` DROP FOREIGN KEY `RendezVous_beneficiaireId_fkey`;

-- DropForeignKey
ALTER TABLE `traitement` DROP FOREIGN KEY `Traitement_beneficiaireId_fkey`;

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
