"use client";

import { useCallback, useEffect, useState } from "react";
import BeneficiaireAutocomplete from "@/components/BeneficiaireAutocomplete";
import styles from "./consultations.module.css";
import Icone from "../../infirmier/Icone";
type Beneficiaire = {
  id: number;
  numeroDossier: string;
  nom: string;
  prenom: string;
  classe: string | null;
};

type Consultation = {
  id: number;
  dateConsultation: string;
  motif: string;
  diagnostic: string | null;
  observations: string | null;
  recommandations: string | null;
  beneficiaire: Beneficiaire | null;
};

type Formulaire = {
  beneficiaireId: string;
  dateConsultation: string;
  motif: string;
  diagnostic: string;
  observations: string;
  recommandations: string;
};

const formulaireVide: Formulaire = {
  beneficiaireId: "",
  dateConsultation: "",
  motif: "",
  diagnostic: "",
  observations: "",
  recommandations: "",
};

function dateLocalePourChamp(date: string | Date) {
  const valeur = new Date(date);
  const decalage = valeur.getTimezoneOffset() * 60000;

  return new Date(valeur.getTime() - decalage)
    .toISOString()
    .slice(0, 16);
}

function afficherDate(date: string) {
  return new Date(date).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function PageConsultationsStagiaire() {
  const [beneficiaires, setBeneficiaires] = useState<Beneficiaire[]>([]);
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [recherche, setRecherche] = useState("");
  const [formulaire, setFormulaire] =
    useState<Formulaire>(formulaireVide);

  const [chargement, setChargement] = useState(true);
  const [enregistrement, setEnregistrement] = useState(false);
  const [formulaireOuvert, setFormulaireOuvert] = useState(false);

  const [consultationEnModification, setConsultationEnModification] =
    useState<number | null>(null);

  const [consultationSelectionnee, setConsultationSelectionnee] =
    useState<Consultation | null>(null);

  const [messageSucces, setMessageSucces] = useState("");
  const [messageErreur, setMessageErreur] = useState("");

  const chargerDonnees = useCallback(async () => {
    try {
      setChargement(true);
      setMessageErreur("");

      const [reponseBeneficiaires, reponseConsultations] =
        await Promise.all([
          fetch("/api/stagiaire/beneficiaires"),
          fetch(
            `/api/stagiaire/consultations?recherche=${encodeURIComponent(
              recherche
            )}`
          ),
        ]);

      const donneesBeneficiaires = await reponseBeneficiaires.json();
      const donneesConsultations = await reponseConsultations.json();

      if (!reponseBeneficiaires.ok) {
        throw new Error(
          donneesBeneficiaires.message ||
            "Impossible de charger les bénéficiaires."
        );
      }

      if (!reponseConsultations.ok) {
        throw new Error(
          donneesConsultations.message ||
            "Impossible de charger les consultations."
        );
      }

      setBeneficiaires(donneesBeneficiaires.beneficiaires ?? []);
      setConsultations(donneesConsultations.consultations ?? []);
    } catch (error) {
      setMessageErreur(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue pendant le chargement."
      );
    } finally {
      setChargement(false);
    }
  }, [recherche]);

  useEffect(() => {
    const delai = setTimeout(() => {
      chargerDonnees();
    }, 250);

    return () => clearTimeout(delai);
  }, [chargerDonnees]);

  function modifierChamp(champ: keyof Formulaire, valeur: string) {
    setFormulaire((precedent) => ({
      ...precedent,
      [champ]: valeur,
    }));
  }

  function ouvrirFormulaire() {
    setFormulaire(formulaireVide);
    setConsultationEnModification(null);
    setMessageErreur("");
    setMessageSucces("");
    setFormulaireOuvert(true);
  }

  function ouvrirModification(consultation: Consultation) {
    if (!consultation.beneficiaire) {
      setMessageErreur(
        "Impossible de modifier cette consultation : le bénéficiaire associé est indisponible."
      );
      return;
    }

    setFormulaire({
      beneficiaireId: String(consultation.beneficiaire.id),
      dateConsultation: dateLocalePourChamp(
        consultation.dateConsultation
      ),
      motif: consultation.motif,
      diagnostic: consultation.diagnostic ?? "",
      observations: consultation.observations ?? "",
      recommandations: consultation.recommandations ?? "",
    });

    setConsultationEnModification(consultation.id);
    setMessageErreur("");
    setMessageSucces("");
    setFormulaireOuvert(true);
  }

  function fermerFormulaire() {
    if (enregistrement) return;

    setFormulaireOuvert(false);
    setConsultationEnModification(null);
    setFormulaire(formulaireVide);
    setMessageErreur("");
  }

  async function enregistrerConsultation(
    evenement: React.FormEvent<HTMLFormElement>
  ) {
    evenement.preventDefault();

    setMessageErreur("");
    setMessageSucces("");

    if (!formulaire.beneficiaireId || !formulaire.motif.trim()) {
      setMessageErreur(
        "Veuillez sélectionner un bénéficiaire et saisir le motif."
      );
      return;
    }

    try {
      setEnregistrement(true);

      const modification = consultationEnModification !== null;

      const reponse = await fetch("/api/stagiaire/consultations", {
        method: modification ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...(modification
            ? { id: consultationEnModification }
            : {}),
          beneficiaireId: Number(formulaire.beneficiaireId),
          dateConsultation: formulaire.dateConsultation,
          motif: formulaire.motif.trim(),
          diagnostic: formulaire.diagnostic.trim(),
          observations: formulaire.observations.trim(),
          recommandations: formulaire.recommandations.trim(),
        }),
      });

      const donnees = await reponse.json();

      if (!reponse.ok) {
        throw new Error(
          donnees.message || "Impossible d'enregistrer la consultation."
        );
      }

      setFormulaireOuvert(false);
      setConsultationEnModification(null);
      setFormulaire(formulaireVide);

      setMessageSucces(
        donnees.message ||
          (modification
            ? "Consultation modifiée avec succès."
            : "Consultation enregistrée avec succès.")
      );

      await chargerDonnees();
    } catch (error) {
      setMessageErreur(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue."
      );
    } finally {
      setEnregistrement(false);
    }
  }

  const nombreConsultations = consultations.length;

  return (
    <main className={styles.page}>
      {/* PRESENTATION DE LA PAGE */}
      <header className={styles.introduction}>
        <div>
          <p className={styles.surtitre}>ESPACE STAGIAIRE</p>
          <h2>Gestion des consultations</h2>
          <p>
            Consultez les dossiers médicaux et assurez le suivi des
            consultations des bénéficiaires.
          </p>
        </div>

        <button
          type="button"
          className={styles.boutonPrincipal}
          onClick={ouvrirFormulaire}
        >
          <span aria-hidden="true">＋</span>
          Nouvelle consultation
        </button>
      </header>

      {messageSucces && (
        <div className={styles.succes}>
          {messageSucces}
        </div>
      )}

      {messageErreur && !formulaireOuvert && (
        <div className={styles.erreur}>
          {messageErreur}
        </div>
      )}

      {/* RESUME */}
      <section className={styles.resume}>
      <div className={styles.resumeIcone}>
  <Icone nom="consultations" taille={25} />
</div>

        <div>
          <span>Consultations affichées</span>
          <strong>{nombreConsultations}</strong>
          <small>Historique des consultations</small>
        </div>
      </section>

      {/* HISTORIQUE */}
      <section className={styles.liste}>
        <div className={styles.listeEntete}>
          <div>
            <h3>Historique des consultations</h3>
            <p>Retrouvez les consultations enregistrées.</p>
          </div>

          <div className={styles.recherche}>
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              placeholder="Rechercher une consultation..."
            />
          </div>
        </div>

        {chargement ? (
          <div className={styles.etatVide}>
            Chargement des consultations...
          </div>
        ) : consultations.length === 0 ? (
          <div className={styles.etatVide}>
            <div className={styles.videIcone}>♡</div>
            <strong>Aucune consultation trouvée</strong>
            <p>Les consultations enregistrées apparaîtront ici.</p>
          </div>
        ) : (
          <div className={styles.tableConteneur}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Date et heure</th>
                  <th>N° dossier</th>
                  <th>Bénéficiaire</th>
                  <th>Motif</th>
                  <th>Diagnostic</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {consultations.map((consultation) => (
                  <tr key={consultation.id}>
                    <td>
                      {afficherDate(consultation.dateConsultation)}
                    </td>

                    <td>
                      <span className={styles.numero}>
                        {consultation.beneficiaire?.numeroDossier ??
                          "Indisponible"}
                      </span>
                    </td>

                    <td>
                      {consultation.beneficiaire ? (
                        <div className={styles.identite}>
                          <span className={styles.avatar}>
                            {consultation.beneficiaire.nom
                              .charAt(0)
                              .toUpperCase()}
                            {consultation.beneficiaire.prenom
                              .charAt(0)
                              .toUpperCase()}
                          </span>
                          <strong>
                            {consultation.beneficiaire.nom}{" "}
                            {consultation.beneficiaire.prenom}
                          </strong>
                        </div>
                      ) : (
                        "Bénéficiaire indisponible"
                      )}
                    </td>

                    <td>{consultation.motif}</td>

                    <td>{consultation.diagnostic || "—"}</td>

                    <td>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button
                          type="button"
                          className={styles.boutonDetails}
                          onClick={() =>
                            setConsultationSelectionnee(consultation)
                          }
                        >
                          Détails
                        </button>

                        <button
                          type="button"
                          className={styles.boutonDetails}
                          onClick={() =>
                            ouvrirModification(consultation)
                          }
                          disabled={!consultation.beneficiaire}
                        >
                          Modifier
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
          {nombreConsultations} consultation(s) affichée(s)
        </div>
      </section>

      {/* FORMULAIRE DE CONSULTATION */}
      {formulaireOuvert && (
        <div className={styles.overlay}>
          <section className={styles.modal}>
            <div className={styles.modalEntete}>
<div className={styles.modalIcone}>
  <Icone nom="consultations" taille={25} />
</div>

              <div className={styles.modalTitre}>
                <h2>
                  {consultationEnModification !== null
                    ? "Modifier la consultation"
                    : "Nouvelle consultation"}
                </h2>
                <p>ESPACE STAGIAIRE</p>
              </div>

              <button
                type="button"
                className={styles.fermer}
                onClick={fermerFormulaire}
                disabled={enregistrement}
                aria-label="Fermer"
              >
                ×
              </button>
            </div>

            <form
              className={styles.formulaire}
              onSubmit={enregistrerConsultation}
            >
              <div className={styles.modalCorps}>
                {messageErreur && (
                  <div className={styles.erreur}>
                    {messageErreur}
                  </div>
                )}

        <label>
  Bénéficiaire *
  <BeneficiaireAutocomplete
    beneficiaires={beneficiaires}
    value={formulaire.beneficiaireId}
    onChange={(value) =>
      modifierChamp("beneficiaireId", value)
    }
    disabled={enregistrement}
    placeholder="Tapez le nom, le prénom ou le numéro de dossier..."
  />
</label>

                <label htmlFor="dateConsultation">
                  Date et heure
                  <input
                    id="dateConsultation"
                    type="datetime-local"
                    value={formulaire.dateConsultation}
                    max={dateLocalePourChamp(new Date())}
                    onChange={(e) =>
                      modifierChamp("dateConsultation", e.target.value)
                    }
                  />
                </label>

                <label htmlFor="motif">
                  Motif
                  <textarea
                    id="motif"
                    value={formulaire.motif}
                    onChange={(e) =>
                      modifierChamp("motif", e.target.value)
                    }
                    maxLength={5000}
                    rows={3}
                    required
                  />
                </label>

                <label htmlFor="diagnostic">
                  Diagnostic
                  <textarea
                    id="diagnostic"
                    value={formulaire.diagnostic}
                    onChange={(e) =>
                      modifierChamp("diagnostic", e.target.value)
                    }
                    maxLength={5000}
                    rows={3}
                  />
                </label>

                <label
                  htmlFor="observations"
                  className={styles.pleineLargeur}
                >
                  Observation
                  <textarea
                    id="observations"
                    value={formulaire.observations}
                    onChange={(e) =>
                      modifierChamp("observations", e.target.value)
                    }
                    maxLength={5000}
                    rows={3}
                  />
                </label>

                <label
                  htmlFor="recommandations"
                  className={styles.pleineLargeur}
                >
                  Recommandation
                  <textarea
                    id="recommandations"
                    value={formulaire.recommandations}
                    onChange={(e) =>
                      modifierChamp("recommandations", e.target.value)
                    }
                    maxLength={5000}
                    rows={3}
                  />
                </label>
              </div>

              <div className={styles.modalPied}>
                <button
                  type="button"
                  className={styles.boutonAnnuler}
                  onClick={fermerFormulaire}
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
                    : consultationEnModification !== null
                      ? "Enregistrer les modifications"
                      : "Enregistrer"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* DETAILS DE LA CONSULTATION */}
      {consultationSelectionnee && (
        <div
          className={styles.overlay}
          onClick={() => setConsultationSelectionnee(null)}
        >
          <section
            className={styles.modalDetail}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalEntete}>
              <div className={styles.modalIcone}>♡</div>

              <div className={styles.modalTitre}>
                <h2>Détails de la consultation</h2>
                <p>DOSSIER MÉDICAL</p>
              </div>

              <button
                type="button"
                className={styles.fermer}
                onClick={() => setConsultationSelectionnee(null)}
                aria-label="Fermer"
              >
                ×
              </button>
            </div>

            <div className={styles.details}>
              <p>
                <strong>Bénéficiaire :</strong>{" "}
                {consultationSelectionnee.beneficiaire
                  ? `${consultationSelectionnee.beneficiaire.nom} ${consultationSelectionnee.beneficiaire.prenom}`
                  : "Bénéficiaire indisponible"}
              </p>

              <p>
                <strong>Numéro de dossier :</strong>{" "}
                {consultationSelectionnee.beneficiaire?.numeroDossier ??
                  "Indisponible"}
              </p>

              <p>
                <strong>Classe :</strong>{" "}
                {consultationSelectionnee.beneficiaire?.classe || "—"}
              </p>

              <p>
                <strong>Date et heure :</strong>{" "}
                {afficherDate(
                  consultationSelectionnee.dateConsultation
                )}
              </p>

              <p>
                <strong>Motif :</strong>{" "}
                {consultationSelectionnee.motif}
              </p>

              <p>
                <strong>Diagnostic :</strong>{" "}
                {consultationSelectionnee.diagnostic || "—"}
              </p>

              <p>
                <strong>Observation :</strong>{" "}
                {consultationSelectionnee.observations || "—"}
              </p>

              <p>
                <strong>Recommandation :</strong>{" "}
                {consultationSelectionnee.recommandations || "—"}
              </p>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}