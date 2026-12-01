-- AlterTable
ALTER TABLE `beneficiaire` ADD COLUMN `age` INTEGER NULL,
    ADD COLUMN `circuit` VARCHAR(100) NULL,
    ADD COLUMN `cycleScolaire` VARCHAR(100) NULL,
    ADD COLUMN `lieuNaissance` VARCHAR(150) NULL;