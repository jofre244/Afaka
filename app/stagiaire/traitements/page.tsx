
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import BeneficiaireAutocomplete from "@/components/BeneficiaireAutocomplete";
import styles from "./traitements.module.css";

type Beneficiaire = {
  id: number;
  nom: string;
  prenom: string;
  numeroDossier: string;
  classe: string | null;
};

type Traitement = {
  id: number;
  beneficiaireId: number;
  nom: string;
  dosage: string | null;
  frequence: string | null;
  dateDebut: string;
  dateFin: string | null;
  instructions: string | null;
  prixTotal: string | number;
  actif: boolean;
  beneficiaire: Beneficiaire | null;
};

type Formulaire = {
  beneficiaireId: string;
  nom: string;
  dosage: string;
  frequence: string;
  dateDebut: string;
  dateFin: string;
  instructions: string;
  prixTotal: string;
};

const formulaireVide: Formulaire = {
  beneficiaireId: "",
  nom: "",
  dosage: "",
  frequence: "",
  dateDebut: "",
  dateFin: "",
  instructions: "",
  prixTotal: "0",
};

function dateAffichee(date: string | null) {
  if (!date) return "Non renseignée";
  return new Date(date).toLocaleDateString("fr-FR");
}

function datePourChamp(date: string | null) {
  if (!date) return "";

  const valeur = new Date(date);
  const decalage = valeur.getTimezoneOffset() * 60000;

  return new Date(valeur.getTime() - decalage)
    .toISOString()
    .slice(0, 16);
}

function prixAffiche(prix: string | number) {
  return `${Number(prix).toLocaleString("fr-FR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} Ar`;
}

export default function TraitementsPage() {
  const [traitements, setTraitements] = useState<Traitement[]>([]);
  const [beneficiaires, setBeneficiaires] = useState<Beneficiaire[]>([]);

  const [recherche, setRecherche] = useState("");
  const [formulaire, setFormulaire] =
    useState<Formulaire>(formulaireVide);

  const [modalOuverte, setModalOuverte] = useState(false);
  const [traitementSelectionne, setTraitementSelectionne] =
    useState<Traitement | null>(null);

  const [chargement, setChargement] = useState(true);
  const [enregistrement, setEnregistrement] = useState(false);

  const [erreur, setErreur] = useState("");
  const [succes, setSucces] = useState("");

  // --------------------------------------------------
  // CHARGER LES TRAITEMENTS
  // --------------------------------------------------

  const chargerTraitements = useCallback(async (terme: string) => {
    setChargement(true);
    setErreur("");

    try {
      const params = new URLSearchParams();

      if (terme.trim()) {
        params.set("recherche", terme.trim());
      }

      const response = await fetch(
        `/api/infirmier/traitements?${params.toString()}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Impossible de charger les traitements."
        );
      }

      setTraitements(data.traitements ?? []);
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

  // --------------------------------------------------
  // CHARGER LES BÉNÉFICIAIRES DU STAGIAIRE
  // --------------------------------------------------

  const chargerBeneficiaires = useCallback(async () => {
    try {
      const response = await fetch(
        "/api/stagiaire/beneficiaires",
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Impossible de charger les bénéficiaires."
        );
      }

      const actifs = (data.beneficiaires ?? []).filter(
        (beneficiaire: { statut?: string }) =>
          beneficiaire.statut === "ACTIF"
      );

      setBeneficiaires(actifs);
    } catch (error) {
      setErreur(
        error instanceof Error
          ? error.message
          : "Impossible de charger les bénéficiaires."
      );
    }
  }, []);

  useEffect(() => {
    chargerBeneficiaires();
  }, [chargerBeneficiaires]);

  useEffect(() => {
    const temporisation = window.setTimeout(() => {
      chargerTraitements(recherche);
    }, 250);

    return () => window.clearTimeout(temporisation);
  }, [recherche, chargerTraitements]);

  // --------------------------------------------------
  // STATISTIQUES
  // --------------------------------------------------

  const statistiques = useMemo(() => {
    const actifs = traitements.filter((item) => item.actif);
    const arretes = traitements.filter((item) => !item.actif);

    const montantTotal = traitements.reduce(
      (total, item) => total + Number(item.prixTotal || 0),
      0
    );

    return {
      total: traitements.length,
      actifs: actifs.length,
      arretes: arretes.length,
      montantTotal,
    };
  }, [traitements]);

  // --------------------------------------------------
  // OUVRIR LE FORMULAIRE D'AJOUT
  // --------------------------------------------------

  function ouvrirAjout() {
    setTraitementSelectionne(null);

    setFormulaire({
      ...formulaireVide,
      dateDebut: datePourChamp(new Date().toISOString()),
    });

    setErreur("");
    setSucces("");
    setModalOuverte(true);
  }

  // --------------------------------------------------
  // OUVRIR LE FORMULAIRE DE MODIFICATION
  // --------------------------------------------------

  function ouvrirModification(traitement: Traitement) {
    setTraitementSelectionne(traitement);

    setFormulaire({
      beneficiaireId: String(traitement.beneficiaireId),
      nom: traitement.nom,
      dosage: traitement.dosage ?? "",
      frequence: traitement.frequence ?? "",
      dateDebut: datePourChamp(traitement.dateDebut),
      dateFin: datePourChamp(traitement.dateFin),
      instructions: traitement.instructions ?? "",
      prixTotal: String(traitement.prixTotal ?? "0"),
    });

    setErreur("");
    setSucces("");
    setModalOuverte(true);
  }

  // --------------------------------------------------
  // FERMER LE FORMULAIRE
  // --------------------------------------------------

  function fermerModal() {
    if (enregistrement) return;

    setModalOuverte(false);
    setTraitementSelectionne(null);
    setFormulaire(formulaireVide);
    setErreur("");
  }

  // --------------------------------------------------
  // MODIFIER UN CHAMP
  // --------------------------------------------------

  function modifierChamp(champ: keyof Formulaire, valeur: string) {
    setFormulaire((ancien) => ({
      ...ancien,
      [champ]: valeur,
    }));
  }

  // --------------------------------------------------
  // AJOUTER OU MODIFIER UN TRAITEMENT
  // --------------------------------------------------

  async function enregistrerTraitement(
    evenement: FormEvent<HTMLFormElement>
  ) {
    evenement.preventDefault();

    setErreur("");
    setSucces("");

    if (
      !formulaire.beneficiaireId ||
      !formulaire.nom.trim() ||
      !formulaire.dateDebut
    ) {
      setErreur(
        "Veuillez sélectionner un bénéficiaire, saisir le médicament et la date de début."
      );
      return;
    }

    if (
      formulaire.prixTotal.trim() === "" ||
      !Number.isFinite(Number(formulaire.prixTotal)) ||
      Number(formulaire.prixTotal) < 0
    ) {
      setErreur("Veuillez saisir un prix total valide.");
      return;
    }

    setEnregistrement(true);

    try {
      const modification = traitementSelectionne !== null;

      const response = await fetch(
        "/api/infirmier/traitements",
        {
          method: modification ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...(modification
              ? { id: traitementSelectionne.id }
              : {}),
            beneficiaireId: Number(formulaire.beneficiaireId),
            nom: formulaire.nom.trim(),
            dosage: formulaire.dosage.trim(),
            frequence: formulaire.frequence.trim(),
            dateDebut: formulaire.dateDebut,
            dateFin: formulaire.dateFin || null,
            instructions: formulaire.instructions.trim(),
            prixTotal: formulaire.prixTotal,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Impossible d'enregistrer le traitement."
        );
      }

      setSucces(data.message || "Traitement enregistré avec succès.");
      setModalOuverte(false);
      setTraitementSelectionne(null);
      setFormulaire(formulaireVide);

      await chargerTraitements(recherche);
    } catch (error) {
      setErreur(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue."
      );
    } finally {
      setEnregistrement(false);
    }
  }

  // --------------------------------------------------
  // AFFICHAGE
  // --------------------------------------------------

  return (
    <main className={styles.page}>
      <section className={styles.introduction}>
        <div>
          <p className={styles.surtitre}>ESPACE STAGIAIRE</p>
          <h1>Gestion des traitements</h1>
          <p>
            Suivi des médicaments remis et des traitements des bénéficiaires.
          </p>
        </div>

        <button
          type="button"
          className={styles.boutonPrincipal}
          onClick={ouvrirAjout}
        >
          <span aria-hidden="true">＋</span>
          Nouveau traitement
        </button>
      </section>

      {erreur && !modalOuverte && (
        <div className={styles.messageErreur} role="alert">
          {erreur}
        </div>
      )}

      {succes && (
        <div className={styles.messageSucces} role="status">
          {succes}
        </div>
      )}

      <section className={styles.resume}>
        <article className={styles.resumeCarte}>
          <span className={styles.resumeLibelle}>
            Total des traitements
          </span>
          <strong>{statistiques.total}</strong>
        </article>

        <article className={styles.resumeCarte}>
          <span className={styles.resumeLibelle}>
            Traitements actifs
          </span>
          <strong>{statistiques.actifs}</strong>
        </article>

        <article className={styles.resumeCarte}>
          <span className={styles.resumeLibelle}>
            Traitements arrêtés
          </span>
          <strong>{statistiques.arretes}</strong>
        </article>

        <article className={styles.resumeCarte}>
          <span className={styles.resumeLibelle}>
            Coût total enregistré
          </span>
          <strong>{prixAffiche(statistiques.montantTotal)}</strong>
        </article>
      </section>

      <section className={styles.liste}>
        <div className={styles.listeEntete}>
          <div>
            <h2>Liste des traitements</h2>
            <p>
              Consultez et recherchez les traitements enregistrés.
            </p>
          </div>

          <div className={styles.recherche}>
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              value={recherche}
              onChange={(evenement) =>
                setRecherche(evenement.target.value)
              }
              placeholder="Rechercher un bénéficiaire ou un médicament..."
              aria-label="Rechercher un traitement"
            />
          </div>
        </div>

        <div className={styles.tableConteneur}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Bénéficiaire</th>
                <th>Médicament</th>
                <th>Dosage</th>
                <th>Fréquence</th>
                <th>Date de début</th>
                <th>Prix total</th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {chargement ? (
                <tr>
                  <td colSpan={8} className={styles.etatTableau}>
                    Chargement des traitements...
                  </td>
                </tr>
              ) : traitements.length === 0 ? (
                <tr>
                  <td colSpan={8} className={styles.etatTableau}>
                    Aucun traitement trouvé.
                  </td>
                </tr>
              ) : (
                traitements.map((traitement) => (
                  <tr key={traitement.id}>
                    <td>
                      {traitement.beneficiaire ? (
                        <strong>
                          {traitement.beneficiaire.prenom}{" "}
                          {traitement.beneficiaire.nom}
                        </strong>
                      ) : (
                        <small style={{ color: "#ad2039" }}>
                          Bénéficiaire supprimé
                        </small>
                      )}
                    </td>

                    <td>{traitement.nom}</td>
                    <td>{traitement.dosage || "—"}</td>
                    <td>{traitement.frequence || "—"}</td>
                    <td>{dateAffichee(traitement.dateDebut)}</td>
                    <td>{prixAffiche(traitement.prixTotal)}</td>

                    <td>
                      <span
                        className={
                          traitement.actif
                            ? styles.statutActif
                            : styles.statutArrete
                        }
                      >
                        {traitement.actif ? "Actif" : "Arrêté"}
                      </span>
                    </td>

                    <td>
                      <div className={styles.actions}>
                        <button
                          type="button"
                          className={styles.boutonModifier}
                          onClick={() =>
                            ouvrirModification(traitement)
                          }
                          title="Modifier le traitement"
                          aria-label="Modifier le traitement"
                        >
                          ✎
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {modalOuverte && (
        <div
          className={styles.overlay}
          onMouseDown={(evenement) => {
            if (evenement.target === evenement.currentTarget) {
              fermerModal();
            }
          }}
        >
          <section
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="titre-modal-traitement"
          >
            <header className={styles.modalEntete}>
              <div className={styles.modalTitre}>
                <div
                  className={styles.iconeTraitement}
                  aria-hidden="true"
                >
                  💊
                </div>

                <div>
                  <p className={styles.surtitre}>DOSSIER MÉDICAL</p>
                  <h2 id="titre-modal-traitement">
                    {traitementSelectionne
                      ? "Modifier le traitement"
                      : "Nouveau traitement"}
                  </h2>
                </div>
              </div>

              <button
                type="button"
                className={styles.boutonFermer}
                onClick={fermerModal}
                disabled={enregistrement}
                aria-label="Fermer"
              >
                ×
              </button>
            </header>

            <form
              onSubmit={enregistrerTraitement}
              className={styles.formulaire}
            >
              <div className={styles.modalCorps}>
                {erreur && (
                  <div className={styles.messageErreur} role="alert">
                    {erreur}
                  </div>
                )}
<div className={styles.champ}>
  <label>
    Bénéficiaire *
  </label>

  <BeneficiaireAutocomplete
    beneficiaires={beneficiaires}
    value={formulaire.beneficiaireId}
    onChange={(value) =>
      modifierChamp("beneficiaireId", value)
    }
    disabled={enregistrement}
    placeholder="Tapez le nom, le prénom ou le numéro de dossier..."
  />
</div>

                <div className={styles.grilleDeux}>
                  <div className={styles.champ}>
                    <label htmlFor="nom">Médicament *</label>
                    <input
                      id="nom"
                      type="text"
                      value={formulaire.nom}
                      onChange={(evenement) =>
                        modifierChamp("nom", evenement.target.value)
                      }
                      maxLength={150}
                      placeholder="Nom du médicament"
                      required
                    />
                  </div>

                  <div className={styles.champ}>
                    <label htmlFor="dosage">Dosage</label>
                    <input
                      id="dosage"
                      type="text"
                      value={formulaire.dosage}
                      onChange={(evenement) =>
                        modifierChamp("dosage", evenement.target.value)
                      }
                      maxLength={100}
                      placeholder="Ex. : 500 mg"
                    />
                  </div>
                </div>

                <div className={styles.grilleDeux}>
                  <div className={styles.champ}>
                    <label htmlFor="frequence">Fréquence</label>
                    <input
                      id="frequence"
                      type="text"
                      value={formulaire.frequence}
                      onChange={(evenement) =>
                        modifierChamp("frequence", evenement.target.value)
                      }
                      maxLength={100}
                      placeholder="Ex. : 2 fois par jour"
                    />
                  </div>

                  <div className={styles.champ}>
                    <label htmlFor="prixTotal">Prix total (Ar)</label>
                    <input
                      id="prixTotal"
                      type="number"
                      min="0"
                      max="99999999.99"
                      step="0.01"
                      value={formulaire.prixTotal}
                      onChange={(evenement) =>
                        modifierChamp(
                          "prixTotal",
                          evenement.target.value
                        )
                      }
                      placeholder="Ex. : 15000"
                    />
                  </div>
                </div>

                <div className={styles.grilleDeux}>
                  <div className={styles.champ}>
                    <label htmlFor="dateDebut">Date de début *</label>
                    <input
                      id="dateDebut"
                      type="datetime-local"
                      value={formulaire.dateDebut}
                      onChange={(evenement) =>
                        modifierChamp(
                          "dateDebut",
                          evenement.target.value
                        )
                      }
                      required
                    />
                  </div>

                  <div className={styles.champ}>
                    <label htmlFor="dateFin">Date de fin</label>
                    <input
                      id="dateFin"
                      type="datetime-local"
                      value={formulaire.dateFin}
                      onChange={(evenement) =>
                        modifierChamp(
                          "dateFin",
                          evenement.target.value
                        )
                      }
                    />
                  </div>
                </div>

                <div className={styles.champ}>
                  <label htmlFor="instructions">Instructions</label>
                  <textarea
                    id="instructions"
                    value={formulaire.instructions}
                    onChange={(evenement) =>
                      modifierChamp(
                        "instructions",
                        evenement.target.value
                      )
                    }
                    rows={3}
                    placeholder="Précisions sur la prise du médicament..."
                  />
                </div>

                <p className={styles.aidePrix}>
                  Indiquez le coût total des médicaments remis au
                  bénéficiaire, et non le prix d'une seule unité.
                </p>
              </div>

              <footer className={styles.modalPied}>
                <button
                  type="button"
                  className={styles.boutonAnnuler}
                  onClick={fermerModal}
                  disabled={enregistrement}
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  className={styles.boutonPrincipal}
                  disabled={enregistrement}
                >
                  {enregistrement
                    ? "Enregistrement..."
                    : traitementSelectionne
                      ? "Enregistrer les modifications"
                      : "Enregistrer"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}