-- CreateTable
CREATE TABLE `Utilisateur` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nom` VARCHAR(100) NOT NULL,
    `prenom` VARCHAR(100) NOT NULL,
    `telephone` VARCHAR(30) NULL,
    `email` VARCHAR(191) NOT NULL,
    `motDePasse` VARCHAR(255) NOT NULL,
    `role` ENUM('ADMIN', 'INFIRMIER', 'STAGIAIRE') NOT NULL DEFAULT 'STAGIAIRE',
    `actif` BOOLEAN NOT NULL DEFAULT true,
    `doitChangerMotDePasse` BOOLEAN NOT NULL DEFAULT false,
    `derniereConnexion` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Utilisateur_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Beneficiaire` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `numeroDossier` VARCHAR(50) NOT NULL,
    `nom` VARCHAR(100) NOT NULL,
    `prenom` VARCHAR(100) NOT NULL,
    `sexe` ENUM('MASCULIN', 'FEMININ', 'AUTRE') NOT NULL,
    `dateNaissance` DATETIME(3) NULL,
    `telephone` VARCHAR(30) NULL,
    `adresse` VARCHAR(255) NULL,
    `personneAContacter` VARCHAR(150) NULL,
    `telephoneUrgence` VARCHAR(30) NULL,
    `telephoneParent` VARCHAR(30) NULL,
    `classe` VARCHAR(50) NULL,
    `statut` ENUM('ACTIF', 'INACTIF') NOT NULL DEFAULT 'ACTIF',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `Beneficiaire_numeroDossier_key`(`numeroDossier`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `CasSanitaire` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `beneficiaireId` INTEGER NOT NULL,
    `titre` VARCHAR(150) NOT NULL,
    `description` TEXT NOT NULL,
    `dateOuverture` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `dateCloture` DATETIME(3) NULL,
    `statut` ENUM('NOUVEAU', 'EN_COURS', 'RESOLU', 'FERME') NOT NULL DEFAULT 'NOUVEAU',
    `observations` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `CasSanitaire_beneficiaireId_idx`(`beneficiaireId`),
    INDEX `CasSanitaire_statut_idx`(`statut`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Constante` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `beneficiaireId` INTEGER NOT NULL,
    `temperature` DOUBLE NULL,
    `tensionArterielle` VARCHAR(20) NULL,
    `frequenceCardiaque` INTEGER NULL,
    `frequenceRespiratoire` INTEGER NULL,
    `saturationOxygene` DOUBLE NULL,
    `poids` DOUBLE NULL,
    `taille` DOUBLE NULL,
    `observations` TEXT NULL,
    `dateMesure` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Constante_beneficiaireId_dateMesure_idx`(`beneficiaireId`, `dateMesure`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Consultation` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `beneficiaireId` INTEGER NOT NULL,
    `dateConsultation` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `motif` TEXT NOT NULL,
    `diagnostic` TEXT NULL,
    `observations` TEXT NULL,
    `recommandations` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Consultation_beneficiaireId_dateConsultation_idx`(`beneficiaireId`, `dateConsultation`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Traitement` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `beneficiaireId` INTEGER NOT NULL,
    `nom` VARCHAR(150) NOT NULL,
    `dosage` VARCHAR(100) NULL,
    `frequence` VARCHAR(100) NULL,
    `dateDebut` DATETIME(3) NOT NULL,
    `dateFin` DATETIME(3) NULL,
    `instructions` TEXT NULL,
    `prixTotal` DECIMAL(10, 2) NOT NULL DEFAULT 0,
    `actif` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Traitement_beneficiaireId_idx`(`beneficiaireId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `RendezVous` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `beneficiaireId` INTEGER NOT NULL,
    `dateHeure` DATETIME(3) NOT NULL,
    `motif` TEXT NOT NULL,
    `statut` ENUM('PLANIFIE', 'EFFECTUE', 'ANNULE') NOT NULL DEFAULT 'PLANIFIE',
    `observations` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `RendezVous_dateHeure_statut_idx`(`dateHeure`, `statut`),
    INDEX `RendezVous_beneficiaireId_idx`(`beneficiaireId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `ParametreAssociation` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `nom` VARCHAR(150) NOT NULL DEFAULT 'AFAKA',
    `logoUrl` VARCHAR(500) NULL,
    `adresse` VARCHAR(255) NULL,
    `telephone` VARCHAR(30) NULL,
    `email` VARCHAR(191) NULL,
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PreferenceApplication` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `langue` VARCHAR(10) NOT NULL DEFAULT 'fr',
    `theme` VARCHAR(20) NOT NULL DEFAULT 'CLAIR',
    `formatDate` VARCHAR(30) NOT NULL DEFAULT 'DD/MM/YYYY',
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `CasSanitaire` ADD CONSTRAINT `CasSanitaire_beneficiaireId_fkey` FOREIGN KEY (`beneficiaireId`) REFERENCES `Beneficiaire`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Constante` ADD CONSTRAINT `Constante_beneficiaireId_fkey` FOREIGN KEY (`beneficiaireId`) REFERENCES `Beneficiaire`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Consultation` ADD CONSTRAINT `Consultation_beneficiaireId_fkey` FOREIGN KEY (`beneficiaireId`) REFERENCES `Beneficiaire`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Traitement` ADD CONSTRAINT `Traitement_beneficiaireId_fkey` FOREIGN KEY (`beneficiaireId`) REFERENCES `Beneficiaire`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `RendezVous` ADD CONSTRAINT `RendezVous_beneficiaireId_fkey` FOREIGN KEY (`beneficiaireId`) REFERENCES `Beneficiaire`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
