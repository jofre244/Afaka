
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Icone from "../Icone";
import styles from "./beneficiaires.module.css";

type Beneficiaire = {
  id: number;
  nom: string;
  prenom: string;
  classe: string | null;
  sexe: "MASCULIN" | "FEMININ" | "AUTRE";
  dateNaissance: string | null;
  telephoneParent: string | null;
  statut: "ACTIF" | "INACTIF";
  createdAt: string;
};

type Formulaire = {
  nom: string;
  prenom: string;
  classe: string;
  sexe: string;
  dateNaissance: string;
  telephoneParent: string;
};
type ChampImportable =
  | "nom"
  | "prenom"
  | "classe"
  | "sexe"
  | "telephoneParent"
  | "dateNaissance";

type ColonneImport = {
  index: number;
  entete: string;
  champ: ChampImportable | null;
  confiance: "elevee" | "moyenne" | "faible";
  raison: string;
};

const champsObligatoires: ChampImportable[] = [
  "nom",
  "prenom",
  "classe",
  "sexe",
  "telephoneParent",
  "dateNaissance",
];

const champsDisponibles: {
  valeur: ChampImportable;
  libelle: string;
}[] = [
  { valeur: "nom", libelle: "Nom" },
  { valeur: "prenom", libelle: "Prenom" },
  { valeur: "classe", libelle: "Classe" },
  { valeur: "sexe", libelle: "Sexe" },
  { valeur: "telephoneParent", libelle: "Telephone du parent" },
  { valeur: "dateNaissance", libelle: "Date de naissance" },
];

const formulaireVide: Formulaire = {
  nom: "",
  prenom: "",
  classe: "",
  sexe: "",
  dateNaissance: "",
  telephoneParent: "",
};

function dateAffichee(date: string | null) {
  if (!date) return "Non renseignée";

  return new Date(date).toLocaleDateString("fr-FR", {
    timeZone: "UTC",
  });
}

export default function BeneficiairesPage() {
  const [beneficiaires, setBeneficiaires] = useState<Beneficiaire[]>([]);
  const [recherche, setRecherche] = useState("");
  const [formulaire, setFormulaire] = useState<Formulaire>(formulaireVide);

  const [modalOuverte, setModalOuverte] = useState(false);
  const [beneficiaireSelectionne, setBeneficiaireSelectionne] =
    useState<Beneficiaire | null>(null);

  const [chargement, setChargement] = useState(true);
  const [enregistrement, setEnregistrement] = useState(false);
  const [traitementAction, setTraitementAction] = useState(false);
  const [importationEnCours, setImportationEnCours] = useState(false);
const [exportationEnCours, setExportationEnCours] = useState(false);
const [fichierImport, setFichierImport] = useState<File | null>(null);

const [colonnesImport, setColonnesImport] = useState<ColonneImport[]>([]);

const [modalImportOuverte, setModalImportOuverte] = useState(false);

const [confirmationImportEnCours, setConfirmationImportEnCours] =
  useState(false);

  const [erreur, setErreur] = useState("");
  const [succes, setSucces] = useState("");

  // Charger les bénéficiaires
  const chargerBeneficiaires = useCallback(async (terme: string) => {
    setChargement(true);
    setErreur("");

    try {
      const params = new URLSearchParams();

      if (terme.trim()) {
        params.set("recherche", terme.trim());
      }

      const response = await fetch(
        `/api/infirmier/beneficiaires?${params.toString()}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Impossible de charger les dossiers."
        );
      }

      setBeneficiaires(data.beneficiaires ?? []);
    } catch (error) {
      setErreur(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue."
      );
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => {
    const temporisation = window.setTimeout(() => {
      void chargerBeneficiaires(recherche);
    }, 250);

    return () => window.clearTimeout(temporisation);
  }, [recherche, chargerBeneficiaires]);

  // Modifier un champ du formulaire
  function modifierChamp(champ: keyof Formulaire, valeur: string) {
    setFormulaire((precedent) => ({
      ...precedent,
      [champ]: valeur,
    }));
  }
   // Reconnaissance locale des en-tetes avant toute importation
  async function importerFichier(champ: HTMLInputElement) {
    const fichier = champ.files?.[0];

    if (!fichier) return;

    setImportationEnCours(true);
    setErreur("");
    setSucces("");

    try {
      const formulaireImport = new FormData();
      formulaireImport.append("fichier", fichier);

      const response = await fetch(
        "/api/infirmier/beneficiaires/previsualiser-import",
        {
          method: "POST",
          body: formulaireImport,
        }
      );

      const data = await response.json();

      if (!response.ok || !data.succes) {
        throw new Error(
          data.message || "Impossible d'analyser les colonnes du fichier."
        );
      }

      const champsValides = champsDisponibles.map((item) => item.valeur);

      const colonnes: ColonneImport[] = (data.colonnes ?? []).map(
        (colonne: {
          index: number;
          entete: string;
          champ: string | null;
          confiance: "elevee" | "moyenne" | "faible";
          raison: string;
        }) => ({
          index: colonne.index,
          entete: colonne.entete,
          champ:
            colonne.champ &&
            champsValides.includes(colonne.champ as ChampImportable)
              ? (colonne.champ as ChampImportable)
              : null,
          confiance: colonne.confiance,
          raison: colonne.raison,
        })
      );

      setFichierImport(fichier);
      setColonnesImport(colonnes);
      setModalImportOuverte(true);
    } catch (error) {
      setErreur(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue pendant l'analyse."
      );
    } finally {
      setImportationEnCours(false);
      champ.value = "";
    }
  }

  // Modifier la correspondance d'une colonne
  function modifierCorrespondance(
    index: number,
    valeur: string
  ) {
    setColonnesImport((precedentes) =>
      precedentes.map((colonne) =>
        colonne.index === index
          ? {
              ...colonne,
              champ: valeur
                ? (valeur as ChampImportable)
                : null,
            }
          : colonne
      )
    );
  }

  // Fermer et réinitialiser la prévisualisation
  function fermerImport() {
    if (confirmationImportEnCours) return;

    setModalImportOuverte(false);
    setFichierImport(null);
    setColonnesImport([]);
    setErreur("");
  }

  // Champs obligatoires encore non associés
  const champsManquants = champsObligatoires.filter(
    (champ) =>
      !colonnesImport.some((colonne) => colonne.champ === champ)
  );

  // Confirmer l'importation après vérification manuelle
  async function confirmerImport() {
    if (!fichierImport || champsManquants.length > 0) return;

    setConfirmationImportEnCours(true);
    setErreur("");
    setSucces("");

    try {
      const correspondances = colonnesImport
        .filter(
          (
            colonne
          ): colonne is ColonneImport & { champ: ChampImportable } =>
            colonne.champ !== null
        )
        .map((colonne) => ({
          index: colonne.index,
          champ: colonne.champ,
        }));

      const formulaireImport = new FormData();
      formulaireImport.append("fichier", fichierImport);
      formulaireImport.append(
        "correspondances",
        JSON.stringify(correspondances)
      );

      const response = await fetch(
        "/api/infirmier/beneficiaires/confirmer-import",
        {
          method: "POST",
          body: formulaireImport,
        }
      );

      const data = await response.json();

      if (!response.ok || !data.succes) {
        throw new Error(
          data.message || "Impossible de confirmer l'importation."
        );
      }

      let message =
        `Importation terminée : ${data.importes} bénéficiaire(s) importé(s), ` +
        `${data.rejetes} ligne(s) rejetée(s).`;

      if (data.rejets?.length > 0) {
        const details = data.rejets
          .slice(0, 5)
          .map(
            (rejet: { ligne: number; erreur: string }) =>
              `Ligne ${rejet.ligne} : ${rejet.erreur}`
          )
          .join(" | ");

        message += ` Détails : ${details}`;
      }

      setSucces(message);
      setModalImportOuverte(false);
      setFichierImport(null);
      setColonnesImport([]);

      await chargerBeneficiaires(recherche);
    } catch (error) {
      setErreur(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue pendant l'importation."
      );
    } finally {
      setConfirmationImportEnCours(false);
    }
  }

  // Exporter les bénéficiaires en Excel ou CSV
  async function exporterBeneficiaires(
    format: "excel" | "csv"
  ) {
    setExportationEnCours(true);
    setErreur("");

    try {
      const response = await fetch(
        `/api/infirmier/beneficiaires/import-export?format=${format}`
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(
          data.message || "Impossible d'exporter les bénéficiaires."
        );
      }

      const fichier = await response.blob();
      const url = window.URL.createObjectURL(fichier);
      const lien = document.createElement("a");

      lien.href = url;
      lien.download =
        format === "excel"
          ? "beneficiaires.xlsx"
          : "beneficiaires.csv";

      document.body.appendChild(lien);
      lien.click();
      lien.remove();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      setErreur(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue pendant l'exportation."
      );
    } finally {
      setExportationEnCours(false);
    }
  }

  // Ouvrir le formulaire de création
  function ouvrirFormulaire() {
    setBeneficiaireSelectionne(null);
    setFormulaire(formulaireVide);
    setErreur("");
    setSucces("");
    setModalOuverte(true);
  }

  // Ouvrir le formulaire de modification
  function ouvrirModification(beneficiaire: Beneficiaire) {
    setBeneficiaireSelectionne(beneficiaire);

    setFormulaire({
      nom: beneficiaire.nom,
      prenom: beneficiaire.prenom,
      classe: beneficiaire.classe ?? "",
      sexe: beneficiaire.sexe,
      dateNaissance: beneficiaire.dateNaissance
        ? beneficiaire.dateNaissance.slice(0, 10)
        : "",
      telephoneParent: beneficiaire.telephoneParent ?? "",
    });

    setErreur("");
    setSucces("");
    setModalOuverte(true);
  }

  // Fermer le formulaire
  function fermerFormulaire() {
    if (!enregistrement) {
      setModalOuverte(false);
      setBeneficiaireSelectionne(null);
      setFormulaire(formulaireVide);
      setErreur("");
    }
  }

  // Créer ou modifier un bénéficiaire
  async function enregistrerBeneficiaire(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setErreur("");
    setSucces("");
    setEnregistrement(true);

    try {
      const modification = beneficiaireSelectionne !== null;

      const response = await fetch("/api/infirmier/beneficiaires", {
        method: modification ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...formulaire,
          ...(modification
            ? { id: beneficiaireSelectionne.id }
            : {}),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "L'enregistrement a échoué."
        );
      }

      setModalOuverte(false);
      setBeneficiaireSelectionne(null);
      setFormulaire(formulaireVide);

      setSucces(
        modification
          ? "Les informations du bénéficiaire ont été modifiées."
          : `Bénéficiaire enregistré. Numéro de dossier : ${data.beneficiaire.numeroDossier}`
      );

      await chargerBeneficiaires(recherche);
    } catch (error) {
      setErreur(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue pendant l'enregistrement."
      );
    } finally {
      setEnregistrement(false);
    }
  }

  // Archiver un bénéficiaire sans supprimer son historique médical
  async function archiverBeneficiaire(beneficiaire: Beneficiaire) {
    const confirmation = window.confirm(
      `Voulez-vous vraiment archiver ${beneficiaire.nom} ${beneficiaire.prenom} ? Son historique médical sera conservé.`
    );

    if (!confirmation) return;

    setTraitementAction(true);
    setErreur("");
    setSucces("");

    try {
      const response = await fetch("/api/infirmier/beneficiaires", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: beneficiaire.id,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "L'archivage a échoué."
        );
      }

      setSucces(
        `${beneficiaire.nom} ${beneficiaire.prenom} a été archivé.`
      );

      await chargerBeneficiaires(recherche);
    } catch (error) {
      setErreur(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue pendant l'archivage."
      );
    } finally {
      setTraitementAction(false);
    }
  }




  return (
    <div className={styles.page}>
      <section className={styles.introduction}>
        <div>
          <span className={styles.surtitre}>ESPACE INFIRMIER</span>
          <h2>Gestion des bénéficiaires</h2>
          <p>
            Enregistrez les enfants et retrouvez rapidement leurs dossiers.
          </p>
        </div>

        <div className={styles.actionsIntroduction}>
  <button
    className={styles.boutonPrincipal}
    type="button"
    onClick={ouvrirFormulaire}
  >
    <Icone nom="beneficiaires" taille={19} />
    Nouveau bénéficiaire
  </button>

  <label
    htmlFor="fichier-beneficiaires"
    className={styles.boutonSecondaire}
    aria-disabled={importationEnCours}
  >
    {importationEnCours ? "Importation..." : "Importer Excel / CSV"}
  </label>

  <input
    id="fichier-beneficiaires"
    className={styles.champFichier}
    type="file"
    accept=".xlsx,.csv"
    disabled={importationEnCours}
    onChange={(event) => importerFichier(event.currentTarget)}
  />

  <button
    className={styles.boutonSecondaire}
    type="button"
    onClick={() => exporterBeneficiaires("excel")}
    disabled={exportationEnCours}
  >
    {exportationEnCours ? "Exportation..." : "Exporter Excel"}
  </button>

  <button
    className={styles.boutonSecondaire}
    type="button"
    onClick={() => exporterBeneficiaires("csv")}
    disabled={exportationEnCours}
  >
    Exporter CSV
  </button>
</div>
      </section>

      <section className={styles.resume}>
        <div className={styles.resumeIcone}>
          <Icone nom="beneficiaires" taille={25} />
        </div>

        <div>
          <span>Total affiché</span>
          <strong>{beneficiaires.length}</strong>
          <small>
            {recherche.trim()
              ? "Résultat(s) de recherche"
              : "Bénéficiaire(s)"}
          </small>
        </div>
      </section>

      <section className={styles.liste}>
        <div className={styles.listeEntete}>
          <div>
            <h3>Liste des bénéficiaires</h3>
            <p>
              Recherche par numéro de dossier, nom, classe ou téléphone du parent.
            </p>
          </div>

          <label className={styles.recherche}>
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              placeholder="Rechercher..."
              value={recherche}
              onChange={(event) => setRecherche(event.target.value)}
            />
          </label>
        </div>

        {succes && (
          <div className={styles.succes} role="status">
            {succes}
          </div>
        )}

        {erreur && !modalOuverte && (
          <div className={styles.erreur} role="alert">
            {erreur}
          </div>
                  )}
                {modalImportOuverte && (
        <div
          className={styles.overlay}
          onMouseDown={(event) => {
            if (
              event.target === event.currentTarget &&
              !confirmationImportEnCours
            ) {
              fermerImport();
            }
          }}
        >
          <section
            className={styles.modalImport}
            role="dialog"
            aria-modal="true"
            aria-labelledby="titre-import"
          >
            <header className={styles.enteteImport}>
              <div>
                <h2 id="titre-import">Vérification des colonnes</h2>
                <p>
                  Fichier : {fichierImport?.name}
                </p>
              </div>

              <button
                type="button"
                className={styles.fermer}
                onClick={fermerImport}
                disabled={confirmationImportEnCours}
                aria-label="Fermer"
              >
                ×
              </button>
            </header>

            <div className={styles.corpsImport}>
            <p className={styles.introductionImport}>
  La reconnaissance automatique a propose les correspondances suivantes.
  Verifie chaque colonne et corrige les associations si necessaire.
</p>

             <div className={styles.infoImport}>
  <strong>Champs obligatoires :</strong>
  <span>
    Nom, prenom, classe, sexe, telephone du parent et date de naissance.
  </span>
</div>

              {champsManquants.length > 0 && (
                <div className={styles.avertissementImport} role="alert">
                  Il manque les correspondances suivantes :{" "}
                  {champsManquants
                    .map(
                      (champ) =>
                        champsDisponibles.find(
                          (item) => item.valeur === champ
                        )?.libelle ?? champ
                    )
                    .join(", ")}
                  .
                </div>
              )}

              <div className={styles.listeColonnesImport}>
                {colonnesImport.map((colonne) => (
                  <div
                    className={styles.ligneCorrespondance}
                    key={colonne.index}
                  >
                    <div className={styles.enteteColonneImport}>
                      <strong>{colonne.entete}</strong>

                      <span
                        className={`${styles.badgeConfiance} ${
                          styles[`confiance_${colonne.confiance}`]
                        }`}
                      >
                        Confiance : {colonne.confiance}
                      </span>

                      {colonne.raison && (
                        <small>{colonne.raison}</small>
                      )}
                    </div>

                    <div className={styles.selectImportConteneur}>
                      <label>
                        Correspond à :
                        <select
                          className={styles.selectImport}
                          value={colonne.champ ?? ""}
                          disabled={confirmationImportEnCours}
                          onChange={(event) =>
                            modifierCorrespondance(
                              colonne.index,
                              event.target.value
                            )
                          }
                        >
                          <option value="">Ignorer cette colonne</option>

                          {champsDisponibles.map((champ) => {
                            const dejaUtilise = colonnesImport.some(
                              (autre) =>
                                autre.index !== colonne.index &&
                                autre.champ === champ.valeur
                            );

                            return (
                              <option
                                key={champ.valeur}
                                value={champ.valeur}
                                disabled={dejaUtilise}
                              >
                                {champ.libelle}
                                {champsObligatoires.includes(champ.valeur)
                                  ? " *"
                                  : ""}
                              </option>
                            );
                          })}
                        </select>
                      </label>
                    </div>
                  </div>
                ))}
              </div>

              <p className={styles.noteImport}>
                * Les champs obligatoires doivent tous être associés.
                Le numéro de dossier et le statut seront générés automatiquement
                par AFAKA.
              </p>

              {erreur && (
                <div className={styles.erreur} role="alert">
                  {erreur}
                </div>
              )}
            </div>

            <footer className={styles.piedImport}>
              <button
                type="button"
                className={styles.boutonAnnuler}
                onClick={fermerImport}
                disabled={confirmationImportEnCours}
              >
                Annuler
              </button>

              <button
                type="button"
                className={styles.boutonPrincipal}
                onClick={confirmerImport}
                disabled={
                  confirmationImportEnCours ||
                  champsManquants.length > 0 ||
                  colonnesImport.length === 0
                }
              >
                {confirmationImportEnCours
                  ? "Importation en cours..."
                  : "Confirmer l'importation"}
              </button>
            </footer>
                 </section>
        </div>
      )}

        {chargement ? (
          <div className={styles.etatVide}>
            Chargement des dossiers...
          </div>
        ) : beneficiaires.length === 0 ? (
          <div className={styles.etatVide}>
            <div className={styles.videIcone}>
              <Icone nom="beneficiaires" taille={32} />
            </div>

            <strong>Aucun bénéficiaire trouvé</strong>

            <p>
              {recherche
                ? "Essayez un autre terme de recherche."
                : "Vous pouvez commencer par enregistrer un bénéficiaire."}
            </p>
          </div>
        ) : (
          <div className={styles.tableConteneur}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Bénéficiaire</th>
                  <th>Classe</th>
                  <th>Sexe</th>
                  <th>Date de naissance</th>
                  <th>Téléphone du parent</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {beneficiaires.map((beneficiaire) => (
                  <tr key={beneficiaire.id}>
                    <td>
                      <div className={styles.identite}>
                        <div className={styles.avatar}>
                          {beneficiaire.prenom.charAt(0).toUpperCase()}
                          {beneficiaire.nom.charAt(0).toUpperCase()}
                        </div>

                        <strong>
                          {beneficiaire.nom} {beneficiaire.prenom}
                        </strong>
                      </div>
                    </td>

                    <td>{beneficiaire.classe || "Non renseignée"}</td>

                    <td>
                      {beneficiaire.sexe === "MASCULIN"
                        ? "Masculin"
                        : beneficiaire.sexe === "FEMININ"
                          ? "Féminin"
                          : "Autre"}
                    </td>

                    <td>
                      {dateAffichee(beneficiaire.dateNaissance)}
                    </td>

                    <td>
                      {beneficiaire.telephoneParent || "Non renseigné"}
                    </td>

                    <td>
                      <div className={styles.actions}>
                        {/* Modifier */}
                        <button
                          type="button"
                          className={styles.boutonIconeModifier}
                          title="Modifier le bénéficiaire"
                          aria-label={`Modifier ${beneficiaire.nom} ${beneficiaire.prenom}`}
                          disabled={traitementAction}
                          onClick={() =>
                            ouvrirModification(beneficiaire)
                          }
                        >
                          <svg
                            viewBox="0 0 24 24"
                            width="18"
                            height="18"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M12 20h9" />
                            <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
                          </svg>
                        </button>

                        {/* Archiver */}
                        <button
                          type="button"
                          className={styles.boutonIconeArchiver}
                          title="Archiver le bénéficiaire"
                          aria-label={`Archiver ${beneficiaire.nom} ${beneficiaire.prenom}`}
                          disabled={traitementAction}
                          onClick={() =>
                            archiverBeneficiaire(beneficiaire)
                          }
                        >
                          <svg
                            viewBox="0 0 24 24"
                            width="18"
                            height="18"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <rect x="3" y="4" width="18" height="4" rx="1" />
                            <path d="M5 8v11a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8" />
                            <path d="M10 12h4" />
                          </svg>
                        </button>

                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className={styles.piedListe}>
          {beneficiaires.length} dossier(s) affiché(s)
        </div>
      </section>

      {modalOuverte && (
        <div
          className={styles.overlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              fermerFormulaire();
            }
          }}
        >
          <section
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="titre-formulaire"
          >
            <header className={styles.modalEntete}>
              <div className={styles.modalIcone}>
                <Icone nom="beneficiaires" taille={25} />
              </div>

              <div className={styles.modalTitre}>
                <h2 id="titre-formulaire">
                  {beneficiaireSelectionne
                    ? "Modifier le bénéficiaire"
                    : "Nouveau bénéficiaire"}
                </h2>

                <p>
                  {beneficiaireSelectionne
                    ? "Corrigez les informations du dossier"
                    : "Les informations essentielles"}
                </p>
              </div>

              <button
                className={styles.fermer}
                type="button"
                onClick={fermerFormulaire}
                disabled={enregistrement}
                aria-label="Fermer le formulaire"
              >
                ×
              </button>
            </header>

            <form
              className={styles.formulaire}
              onSubmit={enregistrerBeneficiaire}
            >
              <div className={styles.modalCorps}>
                {erreur && (
                  <div className={styles.erreur} role="alert">
                    {erreur}
                  </div>
                )}

                <label>
                  Nom *
                  <input
                    required
                    maxLength={100}
                    value={formulaire.nom}
                    onChange={(event) =>
                      modifierChamp("nom", event.target.value)
                    }
                    placeholder="Nom de famille"
                  />
                </label>

                <label>
                  Prénom *
                  <input
                    required
                    maxLength={100}
                    value={formulaire.prenom}
                    onChange={(event) =>
                      modifierChamp("prenom", event.target.value)
                    }
                    placeholder="Prénom"
                  />
                </label>

                <label>
                  Classe *
                  <input
                    required
                    maxLength={50}
                    value={formulaire.classe}
                    onChange={(event) =>
                      modifierChamp("classe", event.target.value)
                    }
                    placeholder="Ex. : CP1, CE2..."
                  />
                </label>

                <label>
                  Sexe *
                  <select
                    required
                    value={formulaire.sexe}
                    onChange={(event) =>
                      modifierChamp("sexe", event.target.value)
                    }
                  >
                    <option value="">Sélectionner</option>
                    <option value="MASCULIN">Masculin</option>
                    <option value="FEMININ">Féminin</option>
                    <option value="AUTRE">Autre</option>
                  </select>
                </label>

                <label>
                  Date de naissance
                  <input
                    type="date"
                    max={new Date().toISOString().slice(0, 10)}
                    value={formulaire.dateNaissance}
                    onChange={(event) =>
                      modifierChamp("dateNaissance", event.target.value)
                    }
                  />
                </label>

                <label>
                  Téléphone du parent *
                  <input
                    required
                    type="tel"
                    maxLength={30}
                    value={formulaire.telephoneParent}
                    onChange={(event) =>
                      modifierChamp("telephoneParent", event.target.value)
                    }
                    placeholder="Numéro du parent"
                  />
                </label>
              </div>

              <footer className={styles.modalPied}>
                <button
                  className={styles.boutonAnnuler}
                  type="button"
                  onClick={fermerFormulaire}
                  disabled={enregistrement}
                >
                  Annuler
                </button>

                <button
                  className={styles.boutonPrincipal}
                  type="submit"
                  disabled={enregistrement}
                >
                  {enregistrement
                    ? "Enregistrement..."
                    : beneficiaireSelectionne
                      ? "Enregistrer les modifications"
                      : "Enregistrer"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}