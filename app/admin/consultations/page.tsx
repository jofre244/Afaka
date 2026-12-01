
"use client";

import { useCallback, useEffect, useState } from "react";
import styles from "./consultations.module.css";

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

export default function AdminConsultationsPage() {
  const [consultations, setConsultations] = useState<Consultation[]>([]);
  const [recherche, setRecherche] = useState("");
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [consultationSelectionnee, setConsultationSelectionnee] =
    useState<Consultation | null>(null);

  const chargerConsultations = useCallback(async (terme: string) => {
    try {
      setErreur("");
      setChargement(true);

      const params = new URLSearchParams();
      if (terme.trim()) {
        params.set("recherche", terme.trim());
      }

      const reponse = await fetch(
        `/api/infirmier/consultations?${params.toString()}`,
        { cache: "no-store" }
      );

      const donnees = await reponse.json();

      if (!reponse.ok) {
        throw new Error(
          donnees.message || "Impossible de charger les consultations."
        );
      }

      setConsultations(
        Array.isArray(donnees.consultations) ? donnees.consultations : []
      );
    } catch (error) {
      setErreur(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue pendant le chargement."
      );
      setConsultations([]);
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => {
    const delai = setTimeout(() => {
      chargerConsultations(recherche);
    }, 250);

    return () => clearTimeout(delai);
  }, [recherche, chargerConsultations]);

  function afficherDate(date: string) {
    const valeur = new Date(date);

    if (Number.isNaN(valeur.getTime())) {
      return "Date inconnue";
    }

    return valeur.toLocaleString("fr-FR", {
      dateStyle: "short",
      timeStyle: "short",
    });
  }

  return (
    <div className={styles.page}>
      <header className={styles.intro}>
        <div>
          <p className={styles.surTitre}>ESPACE ADMINISTRATEUR</p>
          <h1>Gestion des consultations</h1>
          <p className={styles.description}>
            Consultez les consultations enregistrées et les dossiers médicaux
            des bénéficiaires.
          </p>
        </div>
      </header>

      <section className={styles.resume}>
        <div>
          <span className={styles.resumeNombre}>
            {consultations.length}
          </span>
          <span className={styles.resumeTexte}>
            consultation{consultations.length > 1 ? "s" : ""} affichée
            {consultations.length > 1 ? "s" : ""}
          </span>
        </div>
      </section>

      <section className={styles.liste}>
        <div className={styles.listeEntete}>
          <div>
            <h2>Historique des consultations</h2>
            <p>Liste des consultations enregistrées dans le système</p>
          </div>

          <button
            type="button"
            className={styles.boutonActualiser}
            onClick={() => chargerConsultations(recherche)}
            disabled={chargement}
          >
            Actualiser
          </button>
        </div>

        <div className={styles.recherche}>
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            value={recherche}
            onChange={(e) => setRecherche(e.target.value)}
            placeholder="Rechercher un bénéficiaire, un dossier, un motif..."
            aria-label="Rechercher une consultation"
          />
        </div>

        {erreur && (
          <div className={styles.messageErreur} role="alert">
            {erreur}
          </div>
        )}

        {chargement ? (
          <div className={styles.messageEtat}>
            Chargement des consultations...
          </div>
        ) : consultations.length === 0 ? (
          <div className={styles.messageEtat}>
            {recherche
              ? "Aucune consultation ne correspond à votre recherche."
              : "Aucune consultation n'a encore été enregistrée."}
          </div>
        ) : (
          <div className={styles.tableauConteneur}>
            <table className={styles.tableau}>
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
                {consultations.map((consultation) => (
                  <tr key={consultation.id}>
                    <td>{afficherDate(consultation.dateConsultation)}</td>
                    <td>
                      {consultation.beneficiaire?.numeroDossier ?? "—"}
                    </td>
                    <td>
                      {consultation.beneficiaire
                        ? `${consultation.beneficiaire.prenom} ${consultation.beneficiaire.nom}`
                        : "Bénéficiaire inconnu"}
                    </td>
                    <td className={styles.celluleTexte}>
                      {consultation.motif}
                    </td>
                    <td className={styles.celluleTexte}>
                      {consultation.diagnostic || "—"}
                    </td>
                    <td>
                      <button
                        type="button"
                        className={styles.boutonVoir}
                        onClick={() =>
                          setConsultationSelectionnee(consultation)
                        }
                      >
                        Voir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {consultationSelectionnee && (
        <div
          className={styles.overlay}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setConsultationSelectionnee(null);
            }
          }}
        >
          <section
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="titre-detail-consultation"
          >
            <div className={styles.modalEntete}>
              <div>
                <p className={styles.modalSurTitre}>DOSSIER MÉDICAL</p>
                <h2 id="titre-detail-consultation">
                  Détails de la consultation
                </h2>
              </div>

              <button
                type="button"
                className={styles.boutonFermer}
                onClick={() => setConsultationSelectionnee(null)}
                aria-label="Fermer"
              >
                ×
              </button>
            </div>

            <div className={styles.details}>
              <div className={styles.blocBeneficiaire}>
                <span className={styles.libelle}>Bénéficiaire</span>
                <strong>
                  {consultationSelectionnee.beneficiaire
                    ? `${consultationSelectionnee.beneficiaire.prenom} ${consultationSelectionnee.beneficiaire.nom}`
                    : "Bénéficiaire inconnu"}
                </strong>

                <span className={styles.numeroDossier}>
                  N° dossier :{" "}
                  {consultationSelectionnee.beneficiaire?.numeroDossier ?? "—"}
                </span>

                {consultationSelectionnee.beneficiaire?.classe && (
                  <span className={styles.numeroDossier}>
                    Classe : {consultationSelectionnee.beneficiaire.classe}
                  </span>
                )}
              </div>

              <div className={styles.champDetail}>
                <span className={styles.libelle}>Date et heure</span>
                <p>
                  {afficherDate(consultationSelectionnee.dateConsultation)}
                </p>
              </div>

              <div className={styles.champDetail}>
                <span className={styles.libelle}>Motif de consultation</span>
                <p>{consultationSelectionnee.motif}</p>
              </div>

              <div className={styles.champDetail}>
                <span className={styles.libelle}>Diagnostic</span>
                <p>{consultationSelectionnee.diagnostic || "Non renseigné"}</p>
              </div>

              <div className={styles.champDetail}>
                <span className={styles.libelle}>Observations</span>
                <p>
                  {consultationSelectionnee.observations || "Non renseignées"}
                </p>
              </div>

              <div className={styles.champDetail}>
                <span className={styles.libelle}>Recommandations</span>
                <p>
                  {consultationSelectionnee.recommandations ||
                    "Non renseignées"}
                </p>
              </div>
            </div>

            <div className={styles.modalPied}>
              <button
                type="button"
                className={styles.boutonFermerModal}
                onClick={() => setConsultationSelectionnee(null)}
              >
                Fermer
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}