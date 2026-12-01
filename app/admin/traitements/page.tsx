
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import styles from "./traitements.module.css";

type Beneficiaire = {
  id: number;
  numeroDossier: string;
  nom: string;
  prenom: string;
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
  createdAt?: string;
  beneficiaire: Beneficiaire | null;
};

function dateAffichee(date: string | null | undefined) {
  if (!date) return "Non renseignée";

  const valeur = new Date(date);
  if (Number.isNaN(valeur.getTime())) return "Non renseignée";

  return valeur.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function prixAffiche(prix: string | number | null | undefined) {
  const valeur = Number(prix ?? 0);

  return `${valeur.toLocaleString("fr-FR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} Ar`;
}

export default function AdminTraitementsPage() {
  const [traitements, setTraitements] = useState<Traitement[]>([]);
  const [recherche, setRecherche] = useState("");
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [traitementSelectionne, setTraitementSelectionne] =
    useState<Traitement | null>(null);

  const chargerTraitements = useCallback(async (terme = "") => {
    try {
      setChargement(true);
      setErreur("");

      const parametres = new URLSearchParams();
      if (terme.trim()) {
        parametres.set("recherche", terme.trim());
      }

      const reponse = await fetch(
        `/api/infirmier/traitements?${parametres.toString()}`,
        {
          method: "GET",
          cache: "no-store",
        }
      );

      const donnees = await reponse.json();

      if (!reponse.ok) {
        throw new Error(
          donnees.message || "Impossible de charger les traitements."
        );
      }

      setTraitements(Array.isArray(donnees.traitements) ? donnees.traitements : []);
    } catch (error) {
      setErreur(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue lors du chargement."
      );
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => {
    const temporisation = window.setTimeout(() => {
      chargerTraitements(recherche);
    }, 250);

    return () => window.clearTimeout(temporisation);
  }, [recherche, chargerTraitements]);

  const statistiques = useMemo(() => {
    const actifs = traitements.filter((item) => item.actif).length;
    const arretes = traitements.length - actifs;

    const coutTotal = traitements.reduce(
      (total, item) => total + (Number(item.prixTotal) || 0),
      0
    );

    return {
      total: traitements.length,
      actifs,
      arretes,
      coutTotal,
    };
  }, [traitements]);

  return (
    <div className={styles.page}>
      <header className={styles.entete}>
        <div>
          <p className={styles.surTitre}>ESPACE ADMINISTRATEUR</p>
          <h1>Gestion des traitements</h1>
          <p className={styles.description}>
            Suivi des médicaments remis aux bénéficiaires et des coûts
            enregistrés.
          </p>
        </div>

        <button
          type="button"
          className={styles.boutonActualiser}
          onClick={() => chargerTraitements(recherche)}
          disabled={chargement}
        >
          <span aria-hidden="true">↻</span>
          Actualiser
        </button>
      </header>

      <section className={styles.statistiques}>
        <article className={styles.carteStatistique}>
          <span className={styles.iconeStatistique}>▤</span>
          <div>
            <p>Total des traitements</p>
            <strong>{statistiques.total}</strong>
          </div>
        </article>

        <article className={styles.carteStatistique}>
          <span className={styles.iconeStatistique}>✓</span>
          <div>
            <p>Traitements actifs</p>
            <strong>{statistiques.actifs}</strong>
          </div>
        </article>

        <article className={styles.carteStatistique}>
          <span className={styles.iconeStatistique}>Ⅱ</span>
          <div>
            <p>Traitements arrêtés</p>
            <strong>{statistiques.arretes}</strong>
          </div>
        </article>

        <article className={styles.carteStatistique}>
          <span className={styles.iconeStatistique}>Ar</span>
          <div>
            <p>Coût total enregistré</p>
            <strong className={styles.montant}>
              {prixAffiche(statistiques.coutTotal)}
            </strong>
          </div>
        </article>
      </section>

      <section className={styles.contenu}>
        <div className={styles.barreRecherche}>
          <div className={styles.titreListe}>
            <h2>Liste des traitements</h2>
            <span>{traitements.length} résultat(s)</span>
          </div>

          <div className={styles.champRecherche}>
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              value={recherche}
              onChange={(event) => setRecherche(event.target.value)}
              placeholder="Rechercher un médicament, un bénéficiaire..."
              aria-label="Rechercher un traitement"
            />
            {recherche && (
              <button
                type="button"
                onClick={() => setRecherche("")}
                aria-label="Effacer la recherche"
              >
                ×
              </button>
            )}
          </div>
        </div>

        {erreur && (
          <div className={styles.messageErreur}>
            <p>{erreur}</p>
            <button
              type="button"
              onClick={() => chargerTraitements(recherche)}
            >
              Réessayer
            </button>
          </div>
        )}

        {chargement ? (
          <div className={styles.messageVide}>Chargement des traitements...</div>
        ) : !erreur && traitements.length === 0 ? (
          <div className={styles.messageVide}>
            <span aria-hidden="true">▤</span>
            <strong>Aucun traitement trouvé</strong>
            <p>
              {recherche
                ? "Aucun résultat ne correspond à votre recherche."
                : "Aucun traitement n'a encore été enregistré."}
            </p>
          </div>
        ) : (
          !erreur && (
            <div className={styles.tableauConteneur}>
              <table className={styles.tableau}>
                <thead>
                  <tr>
                    <th>Bénéficiaire</th>
                    <th>Médicament</th>
                    <th>Dosage</th>
                    <th>Fréquence</th>
                    <th>Date de début</th>
                    <th>Coût total</th>
                    <th>Statut</th>
                    <th>Détails</th>
                  </tr>
                </thead>

                <tbody>
                  {traitements.map((traitement) => (
                    <tr key={traitement.id}>
                      <td>
                        <div className={styles.nomBeneficiaire}>
                          <strong>
                            {traitement.beneficiaire
                              ? `${traitement.beneficiaire.prenom} ${traitement.beneficiaire.nom}`
                              : "Bénéficiaire inconnu"}
                          </strong>
                          <small>
                            {traitement.beneficiaire?.numeroDossier || "—"}
                          </small>
                        </div>
                      </td>

                      <td className={styles.nomMedicament}>
                        {traitement.nom}
                      </td>
                      <td>{traitement.dosage || "—"}</td>
                      <td>{traitement.frequence || "—"}</td>
                      <td>{dateAffichee(traitement.dateDebut)}</td>
                      <td className={styles.prix}>
                        {prixAffiche(traitement.prixTotal)}
                      </td>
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
                        <button
                          type="button"
                          className={styles.boutonDetails}
                          onClick={() => setTraitementSelectionne(traitement)}
                        >
                          Voir
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}
      </section>

      {traitementSelectionne && (
        <div
          className={styles.overlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setTraitementSelectionne(null);
            }
          }}
        >
          <section
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="titreDetailsTraitement"
          >
            <div className={styles.enteteModal}>
              <div>
                <p className={styles.surTitre}>DOSSIER DE TRAITEMENT</p>
                <h2 id="titreDetailsTraitement">Détails du traitement</h2>
              </div>

              <button
                type="button"
                className={styles.boutonFermer}
                onClick={() => setTraitementSelectionne(null)}
                aria-label="Fermer"
              >
                ×
              </button>
            </div>

            <div className={styles.corpsModal}>
              <div className={styles.blocDetails}>
                <h3>Informations du bénéficiaire</h3>
                <div className={styles.grilleDetails}>
                  <div>
                    <span>Nom complet</span>
                    <strong>
                      {traitementSelectionne.beneficiaire
                        ? `${traitementSelectionne.beneficiaire.prenom} ${traitementSelectionne.beneficiaire.nom}`
                        : "Bénéficiaire inconnu"}
                    </strong>
                  </div>
                  <div>
                    <span>Numéro de dossier</span>
                    <strong>
                      {traitementSelectionne.beneficiaire?.numeroDossier ||
                        "—"}
                    </strong>
                  </div>
                  <div>
                    <span>Classe</span>
                    <strong>
                      {traitementSelectionne.beneficiaire?.classe || "—"}
                    </strong>
                  </div>
                </div>
              </div>

              <div className={styles.blocDetails}>
                <h3>Informations du médicament</h3>
                <div className={styles.grilleDetails}>
                  <div>
                    <span>Nom du médicament</span>
                    <strong>{traitementSelectionne.nom}</strong>
                  </div>
                  <div>
                    <span>Dosage</span>
                    <strong>{traitementSelectionne.dosage || "—"}</strong>
                  </div>
                  <div>
                    <span>Fréquence</span>
                    <strong>{traitementSelectionne.frequence || "—"}</strong>
                  </div>
                  <div>
                    <span>Date de début</span>
                    <strong>
                      {dateAffichee(traitementSelectionne.dateDebut)}
                    </strong>
                  </div>
                  <div>
                    <span>Date de fin</span>
                    <strong>
                      {dateAffichee(traitementSelectionne.dateFin)}
                    </strong>
                  </div>
                  <div>
                    <span>Statut</span>
                    <strong>
                      {traitementSelectionne.actif ? "Actif" : "Arrêté"}
                    </strong>
                  </div>
                </div>
              </div>

              <div className={styles.blocDetails}>
                <h3>Instructions</h3>
                <p className={styles.instructions}>
                  {traitementSelectionne.instructions || "Aucune instruction."}
                </p>
              </div>

              <div className={styles.coutDetail}>
                <span>Coût total enregistré</span>
                <strong>{prixAffiche(traitementSelectionne.prixTotal)}</strong>
              </div>
            </div>

            <div className={styles.piedModal}>
              <button
                type="button"
                onClick={() => setTraitementSelectionne(null)}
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