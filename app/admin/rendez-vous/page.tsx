"use client";

import { useCallback, useEffect, useState } from "react";
import styles from "./rendez-vous.module.css";

type Statut = "PLANIFIE" | "EFFECTUE" | "ANNULE";

type RendezVous = {
  id: number;
  beneficiaireId: number;
  dateHeure: string;
  motif: string;
  statut: Statut;
  observations: string | null;
  beneficiaire: {
    id: number;
    numeroDossier: string;
    nom: string;
    prenom: string;
    classe: string | null;
  } | null;
};

function afficherDate(date: string) {
  return new Date(date).toLocaleString("fr-FR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

function libelleStatut(statut: Statut) {
  switch (statut) {
    case "PLANIFIE":
      return "Planifié";
    case "EFFECTUE":
      return "Effectué";
    case "ANNULE":
      return "Annulé";
  }
}

export default function RendezVousAdminPage() {
  const [rendezVous, setRendezVous] = useState<RendezVous[]>([]);
  const [recherche, setRecherche] = useState("");
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [detail, setDetail] = useState<RendezVous | null>(null);

  const chargerRendezVous = useCallback(async () => {
    setChargement(true);
    setErreur("");

    try {
      const response = await fetch(
        `/api/infirmier/rendez-vous?recherche=${encodeURIComponent(recherche)}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Impossible de charger les rendez-vous."
        );
      }

      setRendezVous(data.rendezVous ?? []);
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
      void chargerRendezVous();
    }, 250);

    return () => window.clearTimeout(temporisation);
  }, [chargerRendezVous]);

  const nombrePlanifies = rendezVous.filter(
    (item) => item.statut === "PLANIFIE"
  ).length;

  const nombreEffectues = rendezVous.filter(
    (item) => item.statut === "EFFECTUE"
  ).length;

  const nombreAnnules = rendezVous.filter(
    (item) => item.statut === "ANNULE"
  ).length;

  return (
    <main className={styles.page}>
      <section className={styles.introduction}>
        <div>
          <p className={styles.surtitre}>ESPACE ADMINISTRATEUR</p>
          <h1>Rendez-vous</h1>
          <p className={styles.description}>
            Consultez et suivez les rendez-vous des bénéficiaires.
          </p>
        </div>
      </section>

      <section className={styles.resume}>
        <article className={styles.resumeCarte}>
          <span className={styles.resumeIcone}>📅</span>
          <div>
            <p>Total des rendez-vous</p>
            <strong>{rendezVous.length}</strong>
          </div>
        </article>

        <article className={styles.resumeCarte}>
          <span className={styles.resumeIcone}>🕒</span>
          <div>
            <p>Planifiés</p>
            <strong>{nombrePlanifies}</strong>
          </div>
        </article>

        <article className={styles.resumeCarte}>
          <span className={styles.resumeIcone}>✓</span>
          <div>
            <p>Effectués</p>
            <strong>{nombreEffectues}</strong>
          </div>
        </article>

        <article className={styles.resumeCarte}>
          <span className={styles.resumeIcone}>✕</span>
          <div>
            <p>Annulés</p>
            <strong>{nombreAnnules}</strong>
          </div>
        </article>
      </section>

      <section className={styles.liste}>
        <div className={styles.listeEntete}>
          <div>
            <h2>Liste des rendez-vous</h2>
            <p>Consultez les rendez-vous enregistrés.</p>
          </div>

          <div className={styles.recherche}>
            <span>⌕</span>
            <input
              type="search"
              placeholder="Rechercher un bénéficiaire ou un motif..."
              value={recherche}
              onChange={(event) => setRecherche(event.target.value)}
            />
          </div>
        </div>

        {erreur && <p className={styles.erreur}>{erreur}</p>}

        {chargement ? (
          <div className={styles.etatVide}>
            Chargement des rendez-vous...
          </div>
        ) : rendezVous.length === 0 ? (
          <div className={styles.etatVide}>
            <span className={styles.videIcone}>📅</span>
            <h3>Aucun rendez-vous trouvé</h3>
            <p>
              {recherche
                ? "Aucun résultat ne correspond à votre recherche."
                : "Aucun rendez-vous n'a encore été enregistré."}
            </p>
          </div>
        ) : (
          <div className={styles.tableConteneur}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Bénéficiaire</th>
                  <th>Date et heure</th>
                  <th>Motif</th>
                  <th>Statut</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {rendezVous.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className={styles.identite}>
                        <span className={styles.avatar}>
                          {item.beneficiaire?.prenom?.charAt(0) ?? "B"}
                        </span>
                        <div>
                          <strong>
                            {item.beneficiaire
                              ? `${item.beneficiaire.nom} ${item.beneficiaire.prenom}`
                              : "Bénéficiaire supprimé"}
                          </strong>
                          <small>
                            {item.beneficiaire?.numeroDossier ?? "—"}
                          </small>
                        </div>
                      </div>
                    </td>

                    <td>{afficherDate(item.dateHeure)}</td>

                    <td className={styles.motif}>{item.motif}</td>

                    <td>
                      <span
                        className={`${styles.statut} ${
                          styles[item.statut.toLowerCase()]
                        }`}
                      >
                        {libelleStatut(item.statut)}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className={styles.boutonDetails}
                        onClick={() => setDetail(item)}
                        title="Voir les détails"
                      >
                        Détails
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {detail && (
        <div className={styles.overlay} onClick={() => setDetail(null)}>
          <section
            className={styles.modal}
            onClick={(event) => event.stopPropagation()}
          >
            <header className={styles.modalEntete}>
              <div className={styles.modalIcone}>📋</div>

              <div className={styles.modalTitre}>
                <h2>Détails du rendez-vous</h2>
                <p>Informations du rendez-vous sélectionné.</p>
              </div>

              <button
                type="button"
                className={styles.fermer}
                onClick={() => setDetail(null)}
                aria-label="Fermer"
              >
                ×
              </button>
            </header>

            <div className={styles.modalCorps}>
              <div className={styles.details}>
                <p>
                  <strong>Bénéficiaire :</strong>{" "}
                  {detail.beneficiaire
                    ? `${detail.beneficiaire.nom} ${detail.beneficiaire.prenom}`
                    : "Bénéficiaire supprimé"}
                </p>

                <p>
                  <strong>Numéro de dossier :</strong>{" "}
                  {detail.beneficiaire?.numeroDossier ?? "—"}
                </p>

                <p>
                  <strong>Classe :</strong>{" "}
                  {detail.beneficiaire?.classe || "Non renseignée"}
                </p>

                <p>
                  <strong>Date et heure :</strong>{" "}
                  {afficherDate(detail.dateHeure)}
                </p>

                <p>
                  <strong>Motif :</strong> {detail.motif}
                </p>

                <p>
                  <strong>Statut :</strong>{" "}
                  {libelleStatut(detail.statut)}
                </p>

                <p>
                  <strong>Observations :</strong>
                  <br />
                  {detail.observations || "Aucune observation."}
                </p>
              </div>
            </div>

            <footer className={styles.modalPied}>
              <button
                type="button"
                className={styles.boutonAnnuler}
                onClick={() => setDetail(null)}
              >
                Fermer
              </button>
            </footer>
          </section>
        </div>
      )}
    </main>
  );
}