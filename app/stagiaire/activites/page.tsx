
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Icone from "../../infirmier/Icone";
import styles from "./activites.module.css";

type Beneficiaire = {
  id: number;
  numeroDossier: string;
  nom: string;
  prenom: string;
  classe: string | null;
};

type Activite = {
  id: string;
  type: "CONSULTATION" | "CONSTANTE" | "TRAITEMENT" | "RENDEZ_VOUS";
  date: string;
  beneficiaire: Beneficiaire | null;
  details: string;
  complement: string;
};

type FiltreType = "TOUTES" | Activite["type"];

const nomsTypes: Record<Activite["type"], string> = {
  CONSULTATION: "Consultation",
  CONSTANTE: "Constantes",
  TRAITEMENT: "Traitement",
  RENDEZ_VOUS: "Rendez-vous",
};

function afficherDate(date: string) {
  return new Date(date).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function PageActivitesStagiaire() {
  const [activites, setActivites] = useState<Activite[]>([]);
  const [recherche, setRecherche] = useState("");
  const [filtreType, setFiltreType] = useState<FiltreType>("TOUTES");
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  const chargerActivites = useCallback(async () => {
    try {
      setChargement(true);
      setErreur("");

      const reponse = await fetch("/api/stagiaire/activites", {
        cache: "no-store",
      });

      const donnees = await reponse.json();

      if (!reponse.ok) {
        throw new Error(
          donnees.message || "Impossible de charger le journal de stage."
        );
      }

      setActivites(donnees.activites ?? []);
    } catch (error) {
      setErreur(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue pendant le chargement."
      );
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => {
    chargerActivites();
  }, [chargerActivites]);

  const activitesFiltrees = useMemo(() => {
    const terme = recherche.trim().toLowerCase();

    return activites.filter((activite) => {
      const correspondType =
        filtreType === "TOUTES" || activite.type === filtreType;

      const nomBeneficiaire = activite.beneficiaire
        ? `${activite.beneficiaire.prenom} ${activite.beneficiaire.nom} ${activite.beneficiaire.numeroDossier}`
        : "";

      const texte = [
        nomsTypes[activite.type],
        nomBeneficiaire,
        activite.details,
        activite.complement,
      ]
        .join(" ")
        .toLowerCase();

      return correspondType && texte.includes(terme);
    });
  }, [activites, recherche, filtreType]);

  const nombreConsultations = activites.filter(
    (a) => a.type === "CONSULTATION"
  ).length;

  const nombreConstantes = activites.filter(
    (a) => a.type === "CONSTANTE"
  ).length;

  const nombreTraitements = activites.filter(
    (a) => a.type === "TRAITEMENT"
  ).length;

  const nombreRendezVous = activites.filter(
    (a) => a.type === "RENDEZ_VOUS"
  ).length;

  return (
    <div className={styles.page}>
      <section className={styles.introduction}>
        <div>
          <span className={styles.surtitre}>ESPACE DE FORMATION</span>
          <h2>Journal de stage</h2>
          <p>
            Retrouvez l'historique des activités que vous avez réalisées
            pendant votre stage au centre AFAKA.
          </p>
        </div>

        <button
          type="button"
          className={styles.boutonActualiser}
          onClick={chargerActivites}
          disabled={chargement}
        >
          <Icone nom="dashboard" taille={17} />
          Actualiser
        </button>
      </section>

      <section className={styles.statistiques}>
        <article className={styles.statistique}>
          <span className={styles.statistiqueIcone}>
            <Icone nom="consultations" taille={21} />
          </span>
          <div>
            <small>Total des activités</small>
            <strong>{activites.length}</strong>
          </div>
        </article>

        <article className={styles.statistique}>
          <span className={styles.statistiqueIcone}>
            <Icone nom="consultations" taille={21} />
          </span>
          <div>
            <small>Consultations</small>
            <strong>{nombreConsultations}</strong>
          </div>
        </article>

        <article className={styles.statistique}>
          <span className={styles.statistiqueIcone}>
            <Icone nom="constantes" taille={21} />
          </span>
          <div>
            <small>Constantes</small>
            <strong>{nombreConstantes}</strong>
          </div>
        </article>

        <article className={styles.statistique}>
          <span className={styles.statistiqueIcone}>
            <Icone nom="traitements" taille={21} />
          </span>
          <div>
            <small>Traitements</small>
            <strong>{nombreTraitements}</strong>
          </div>
        </article>

        <article className={styles.statistique}>
          <span className={styles.statistiqueIcone}>
            <Icone nom="rendezvous" taille={21} />
          </span>
          <div>
            <small>Rendez-vous</small>
            <strong>{nombreRendezVous}</strong>
          </div>
        </article>
      </section>

      <section className={styles.liste}>
        <div className={styles.listeEntete}>
          <div>
            <h3>Historique de mes activités</h3>
            <p>
              Les activités sont classées de la plus récente à la plus ancienne.
            </p>
          </div>

          <div className={styles.filtres}>
            <div className={styles.recherche}>
              <Icone nom="dashboard" taille={17} />
              <input
                type="search"
                placeholder="Rechercher une activité..."
                value={recherche}
                onChange={(e) => setRecherche(e.target.value)}
              />
            </div>

            <select
              className={styles.selectFiltre}
              value={filtreType}
              onChange={(e) => setFiltreType(e.target.value as FiltreType)}
              aria-label="Filtrer par type d'activité"
            >
              <option value="TOUTES">Toutes les activités</option>
              <option value="CONSULTATION">Consultations</option>
              <option value="CONSTANTE">Constantes</option>
              <option value="TRAITEMENT">Traitements</option>
              <option value="RENDEZ_VOUS">Rendez-vous</option>
            </select>
          </div>
        </div>

        {erreur && (
          <div className={styles.erreur}>
            {erreur}
            <button type="button" onClick={chargerActivites}>
              Réessayer
            </button>
          </div>
        )}

        {chargement ? (
          <div className={styles.etatVide}>
            Chargement de votre journal de stage...
          </div>
        ) : !erreur && activitesFiltrees.length === 0 ? (
          <div className={styles.etatVide}>
            <span className={styles.videIcone}>
              <Icone nom="consultations" taille={28} />
            </span>
            <strong>
              {activites.length === 0
                ? "Aucune activité enregistrée"
                : "Aucun résultat trouvé"}
            </strong>
            <p>
              {activites.length === 0
                ? "Vos activités apparaîtront ici après leur enregistrement."
                : "Essayez de modifier votre recherche ou votre filtre."}
            </p>
          </div>
        ) : (
          <div className={styles.tableConteneur}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Date et heure</th>
                  <th>Type d'activité</th>
                  <th>Bénéficiaire</th>
                  <th>Détails</th>
                </tr>
              </thead>

              <tbody>
                {activitesFiltrees.map((activite) => (
                  <tr key={activite.id}>
                    <td className={styles.date}>
                      {afficherDate(activite.date)}
                    </td>

                    <td>
                      <span
                        className={`${styles.badgeType} ${
                          styles[activite.type]
                        }`}
                      >
                        {nomsTypes[activite.type]}
                      </span>
                    </td>

                    <td>
                      {activite.beneficiaire ? (
                        <div className={styles.identite}>
                          <strong>
                            {activite.beneficiaire.prenom}{" "}
                            {activite.beneficiaire.nom}
                          </strong>
                          <small>
                            Dossier : {activite.beneficiaire.numeroDossier}
                          </small>
                        </div>
                      ) : (
                        <span className={styles.inconnu}>
                          Bénéficiaire indisponible
                        </span>
                      )}
                    </td>

                    <td className={styles.details}>
                      <strong>{activite.details}</strong>
                      {activite.complement && (
                        <small>{activite.complement}</small>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!chargement && !erreur && activitesFiltrees.length > 0 && (
          <div className={styles.piedListe}>
            {activitesFiltrees.length} activité(s) affichée(s) sur{" "}
            {activites.length}
          </div>
        )}
      </section>

      <div className={styles.info}>
        <Icone nom="sante" taille={21} />
        <p>
          <strong>Confidentialité :</strong> ce journal présente uniquement
          les activités associées à votre compte stagiaire. Les informations
          sanitaires des bénéficiaires restent confidentielles.
        </p>
      </div>
    </div>
  );
}