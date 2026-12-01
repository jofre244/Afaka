
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Icone from "../Icone";
import BeneficiaireAutocomplete from "@/components/BeneficiaireAutocomplete";
import styles from "./consultations.module.css";

type Beneficiaire = {
  id: number;
  numeroDossier: string;
  nom: string;
  prenom: string;
  classe: string | null;
  statut: "ACTIF" | "INACTIF";
};

type Consultation = {
  id: number;
  dateConsultation: string;
  motif: string;
  diagnostic: string | null;
  observations: string | null;
  recommandations: string | null;
  beneficiaire: {
    id: number;
    numeroDossier: string;
    nom: string;
    prenom: string;
    classe: string | null;
  } | null;
};

type Formulaire = {
  beneficiaireId: string;
  dateConsultation: string;
  motif: string;
  diagnostic: string;
  observations: string;
  recommandations: string;
};

function dateLocalePourChamp() {
  const date = new Date();
  const decalage = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - decalage).toISOString().slice(0, 16);
}

function afficherDate(date: string) {
  return new Date(date).toLocaleString("fr-FR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

const formulaireVide = (): Formulaire => ({
  beneficiaireId: "",
  dateConsultation: dateLocalePourChamp(),
  motif: "",
  diagnostic: "",
  observations: "",
  recommandations: "",
});

export default function ConsultationsPage() {
  const [beneficiaires, setBeneficiaires] = useState<Beneficiaire[]>([]);
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [formulaire, setFormulaire] = useState<Formulaire>(formulaireVide());
  const [recherche, setRecherche] = useState("");
  const [chargement, setChargement] = useState(true);
  const [enregistrement, setEnregistrement] = useState(false);
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");
  const [formulaireOuvert, setFormulaireOuvert] = useState(false);
  const [detail, setDetail] = useState<Consultation | null>(null);

  const chargerDonnees = useCallback(async () => {
    setChargement(true);
    setErreur("");

    try {
      const [repBeneficiaires, repConsultations] = await Promise.all([
        fetch("/api/infirmier/beneficiaires", { cache: "no-store" }),
        fetch(
          `/api/infirmier/consultations?recherche=${encodeURIComponent(recherche)}`,
          { cache: "no-store" }
        ),
      ]);

      const dataBeneficiaires = await repBeneficiaires.json();
      const dataConsultations = await repConsultations.json();

      if (!repBeneficiaires.ok) {
        throw new Error(
          dataBeneficiaires.message ||
            "Impossible de charger les bénéficiaires."
        );
      }

      if (!repConsultations.ok) {
        throw new Error(
          dataConsultations.message ||
            "Impossible de charger les consultations."
        );
      }

      setBeneficiaires(
        (dataBeneficiaires.beneficiaires ?? []).filter(
          (b: Beneficiaire) => b.statut === "ACTIF"
        )
      );

      setConsultations(dataConsultations.consultations ?? []);
    } catch (e) {
      setErreur(
        e instanceof Error ? e.message : "Une erreur est survenue."
      );
    } finally {
      setChargement(false);
    }
  }, [recherche]);

  useEffect(() => {
    const temporisation = window.setTimeout(() => {
      void chargerDonnees();
    }, 250);

    return () => window.clearTimeout(temporisation);
  }, [chargerDonnees]);

  function modifierChamp(champ: keyof Formulaire, valeur: string) {
    setFormulaire((precedent) => ({
      ...precedent,
      [champ]: valeur,
    }));
  }

  function ouvrirFormulaire() {
    setFormulaire(formulaireVide());
    setErreur("");
    setMessage("");
    setFormulaireOuvert(true);
  }

  function fermerFormulaire() {
    if (!enregistrement) setFormulaireOuvert(false);
  }

  async function enregistrerConsultation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErreur("");
    setMessage("");

    if (!formulaire.beneficiaireId || !formulaire.motif.trim()) {
      setErreur("Sélectionnez un bénéficiaire et saisissez le motif.");
      return;
    }

    setEnregistrement(true);

    try {
      const response = await fetch("/api/infirmier/consultations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formulaire),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Impossible d'enregistrer la consultation."
        );
      }

      setMessage("La consultation a été enregistrée avec succès.");
      setFormulaire(formulaireVide());
      setFormulaireOuvert(false);

      await chargerDonnees();
    } catch (e) {
      setErreur(
        e instanceof Error
          ? e.message
          : "Une erreur est survenue pendant l'enregistrement."
      );
    } finally {
      setEnregistrement(false);
    }
  }

  return (
    <div className={styles.page}>
      <section className={styles.introduction}>
        <div>
          <span className={styles.surtitre}>ESPACE INFIRMIÈRE</span>
          <h2>Gestion des consultations</h2>
          <p>
            Enregistrez et consultez le suivi sanitaire des bénéficiaires.
          </p>
        </div>

        <button
          className={styles.boutonPrincipal}
          type="button"
          onClick={ouvrirFormulaire}
        >
          <Icone nom="consultations" taille={19} />
          Nouvelle consultation
        </button>
      </section>

      <section className={styles.resume}>
        <div className={styles.resumeIcone}>
          <Icone nom="consultations" taille={25} />
        </div>
        <div>
          <span>Total enregistré</span>
          <strong>{consultations.length}</strong>
          <small>Consultation(s)</small>
        </div>
      </section>

      {message && (
        <div className={styles.succes} role="status">
          {message}
        </div>
      )}

      {erreur && !formulaireOuvert && (
        <div className={styles.erreur} role="alert">
          {erreur}
        </div>
      )}

      <section className={styles.liste}>
        <div className={styles.listeEntete}>
          <div>
            <h3>Historique des consultations</h3>
            <p>Recherchez les consultations déjà enregistrées.</p>
          </div>

          <label className={styles.recherche}>
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              placeholder="Rechercher..."
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
            />
          </label>
        </div>

        {chargement ? (
          <div className={styles.etatVide}>Chargement des données...</div>
        ) : consultations.length === 0 ? (
          <div className={styles.etatVide}>
            <div className={styles.videIcone}>
              <Icone nom="consultations" taille={32} />
            </div>
            <strong>Aucune consultation trouvée</strong>
            <p>
              {recherche
                ? "Essayez un autre terme de recherche."
                : "Vous pouvez commencer par enregistrer une consultation."}
            </p>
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
                  <th>Détails</th>
                </tr>
              </thead>

              <tbody>
                {consultations.map((consultation) => {
                  const beneficiaire = consultation.beneficiaire;

                  return (
                    <tr key={consultation.id}>
                      <td>
                        {afficherDate(consultation.dateConsultation)}
                      </td>

                      <td>
                        <span className={styles.numero}>
                          {beneficiaire?.numeroDossier || "—"}
                        </span>
                      </td>

                      <td>
                        {beneficiaire ? (
                          <div className={styles.identite}>
                            <div className={styles.avatar}>
                              {beneficiaire.prenom
                                .charAt(0)
                                .toUpperCase()}
                              {beneficiaire.nom
                                .charAt(0)
                                .toUpperCase()}
                            </div>

                            <div>
                              <strong>
                                {beneficiaire.nom} {beneficiaire.prenom}
                              </strong>
                              <small>
                                {beneficiaire.classe ||
                                  "Classe non précisée"}
                              </small>
                            </div>
                          </div>
                        ) : (
                          <span>Bénéficiaire indisponible</span>
                        )}
                      </td>

                      <td>{consultation.motif}</td>

                      <td>
                        {consultation.diagnostic || "Non renseigné"}
                      </td>

                      <td>
                        <button
                          type="button"
                          className={styles.boutonDetails}
                          onClick={() => setDetail(consultation)}
                        >
                          Voir
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className={styles.piedListe}>
          {consultations.length} consultation(s) affichée(s)
        </div>
      </section>

      {formulaireOuvert && (
        <div
          className={styles.overlay}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) fermerFormulaire();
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
                <Icone nom="consultations" taille={25} />
              </div>

              <div className={styles.modalTitre}>
                <h2 id="titre-formulaire">Nouvelle consultation</h2>
                <p>Les informations du suivi sanitaire</p>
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
              onSubmit={enregistrerConsultation}
            >
              <div className={styles.modalCorps}>
                {erreur && (
                  <div className={styles.erreur} role="alert">
                    {erreur}
                  </div>
                )}

                {beneficiaires.length === 0 && (
                  <div className={styles.erreur} role="alert">
                    Aucun bénéficiaire actif. Enregistrez d'abord un
                    bénéficiaire.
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
    placeholder="Tapez le nom ou le prénom du bénéficiaire..."
  />
</label>

                <label>
                  Date et heure *
                  <input
                    type="datetime-local"
                    required
                    max={dateLocalePourChamp()}
                    value={formulaire.dateConsultation}
                    onChange={(e) =>
                      modifierChamp("dateConsultation", e.target.value)
                    }
                  />
                </label>

                <label>
                  Motif *
                  <textarea
                    required
                    rows={3}
                    maxLength={5000}
                    value={formulaire.motif}
                    onChange={(e) =>
                      modifierChamp("motif", e.target.value)
                    }
                    placeholder="Motif de la consultation"
                  />
                </label>

                <label>
                  Diagnostic
                  <textarea
                    rows={3}
                    maxLength={5000}
                    value={formulaire.diagnostic}
                    onChange={(e) =>
                      modifierChamp("diagnostic", e.target.value)
                    }
                    placeholder="Diagnostic établi"
                  />
                </label>

                <label className={styles.pleineLargeur}>
                  Observation
                  <textarea
                    rows={3}
                    maxLength={5000}
                    value={formulaire.observations}
                    onChange={(e) =>
                      modifierChamp("observations", e.target.value)
                    }
                    placeholder="Observations médicales"
                  />
                </label>

                <label className={styles.pleineLargeur}>
                  Recommandations
                  <textarea
                    rows={3}
                    maxLength={5000}
                    value={formulaire.recommandations}
                    onChange={(e) =>
                      modifierChamp("recommandations", e.target.value)
                    }
                    placeholder="Conseils et recommandations de suivi"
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
                  disabled={enregistrement || beneficiaires.length === 0}
                >
                  {enregistrement ? "Enregistrement..." : "Enregistrer"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {detail && (
        <div
          className={styles.overlay}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDetail(null);
          }}
        >
          <section
            className={styles.modalDetail}
            role="dialog"
            aria-modal="true"
            aria-labelledby="titre-detail"
          >
            <header className={styles.modalEntete}>
              <div className={styles.modalIcone}>
                <Icone nom="consultations" taille={25} />
              </div>

              <div className={styles.modalTitre}>
                <h2 id="titre-detail">Dossier médical</h2>
                <p>Détail de la consultation</p>
              </div>

              <button
                className={styles.fermer}
                type="button"
                onClick={() => setDetail(null)}
                aria-label="Fermer"
              >
                ×
              </button>
            </header>

            <div className={styles.details}>
              <p>
                <strong>Bénéficiaire :</strong>{" "}
                {detail.beneficiaire
                  ? `${detail.beneficiaire.prenom} ${detail.beneficiaire.nom}`
                  : "Bénéficiaire indisponible"}
              </p>

              <p>
                <strong>N° dossier :</strong>{" "}
                {detail.beneficiaire?.numeroDossier || "—"}
              </p>

              <p>
                <strong>Date :</strong>{" "}
                {afficherDate(detail.dateConsultation)}
              </p>

              <p>
                <strong>Motif :</strong>
                <br />
                {detail.motif}
              </p>

              <p>
                <strong>Diagnostic :</strong>
                <br />
                {detail.diagnostic || "Non renseigné"}
              </p>

              <p>
                <strong>Observations :</strong>
                <br />
                {detail.observations || "Non renseignées"}
              </p>

              <p>
                <strong>Recommandations :</strong>
                <br />
                {detail.recommandations || "Non renseignées"}
              </p>
            </div>

            <footer className={styles.modalPied}>
              <button
                className={styles.boutonPrincipal}
                type="button"
                onClick={() => setDetail(null)}
              >
                Fermer
              </button>
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}