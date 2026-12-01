
"use client";

import { useCallback, useEffect, useState } from "react";
import styles from "./rapports.module.css";

type StatutTotal = {
  statut: string;
  total: number;
};

type Rapports = {
  periode: {
    debut: string | null;
    fin: string | null;
  };
  beneficiaires: {
    total: number;
    actifs: number;
    inactifs: number;
    nouveaux: number;
    parSexe: {
      sexe: string;
      total: number;
    }[];
  };
  consultations: {
    total: number;
    parDate: {
      dateConsultation: string;
    }[];
  };
  casSanitaires: {
    total: number;
    parStatut: StatutTotal[];
  };
  constantes: {
    total: number;
  };
  traitements: {
    total: number;
    actifs: number;
    termines: number;
    depensesEnregistrees: number;
  };
  rendezVous: {
    total: number;
    parStatut: StatutTotal[];
  };
};

const rapportVide: Rapports = {
  periode: {
    debut: null,
    fin: null,
  },
  beneficiaires: {
    total: 0,
    actifs: 0,
    inactifs: 0,
    nouveaux: 0,
    parSexe: [],
  },
  consultations: {
    total: 0,
    parDate: [],
  },
  casSanitaires: {
    total: 0,
    parStatut: [],
  },
  constantes: {
    total: 0,
  },
  traitements: {
    total: 0,
    actifs: 0,
    termines: 0,
    depensesEnregistrees: 0,
  },
  rendezVous: {
    total: 0,
    parStatut: [],
  },
};

function dateLocale() {
  const maintenant = new Date();
  const decalage = maintenant.getTimezoneOffset() * 60000;

  return new Date(maintenant.getTime() - decalage)
    .toISOString()
    .slice(0, 10);
}

function formaterDate(date: Date) {
  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formaterDateTexte(valeur: string) {
  const [annee, mois, jour] = valeur.split("-").map(Number);
  return formaterDate(new Date(annee, mois - 1, jour));
}

function formaterMontant(montant: number) {
  return `${new Intl.NumberFormat("fr-FR", {
    maximumFractionDigits: 0,
  }).format(montant)} Ar`;
}

function pourcentage(valeur: number, total: number) {
  if (total <= 0) return 0;
  return Math.round((valeur / total) * 100);
}

function libelleSexe(sexe: string) {
  const libelles: Record<string, string> = {
    MASCULIN: "Masculin",
    FEMININ: "Féminin",
    AUTRE: "Autre",
  };

  return libelles[sexe] ?? sexe;
}

function libelleStatutCas(statut: string) {
  const libelles: Record<string, string> = {
    NOUVEAU: "Nouveau",
    EN_COURS: "En cours",
    RESOLU: "Résolu",
    FERME: "Fermé",
  };

  return libelles[statut] ?? statut;
}

function libelleStatutRendezVous(statut: string) {
  const libelles: Record<string, string> = {
    PLANIFIE: "Planifié",
    EFFECTUE: "Effectué",
    ANNULE: "Annulé",
  };

  return libelles[statut] ?? statut;
}

function creerDonneesMensuelles(
  dates: { dateConsultation: string }[],
  debut: string,
  fin: string
) {
  const dateDebut = debut
    ? new Date(`${debut}T00:00:00`)
    : dates.length > 0
      ? new Date(dates[0].dateConsultation)
      : new Date();

  const dateFin = fin
    ? new Date(`${fin}T00:00:00`)
    : dates.length > 0
      ? new Date(dates[dates.length - 1].dateConsultation)
      : new Date();

  const curseur = new Date(
    dateDebut.getFullYear(),
    dateDebut.getMonth(),
    1
  );

  const dernierMois = new Date(
    dateFin.getFullYear(),
    dateFin.getMonth(),
    1
  );

  const resultats = new Map<string, number>();

  while (curseur <= dernierMois) {
    const cle = `${curseur.getFullYear()}-${String(
      curseur.getMonth() + 1
    ).padStart(2, "0")}`;

    resultats.set(cle, 0);
    curseur.setMonth(curseur.getMonth() + 1);
  }

  dates.forEach((item) => {
    const date = new Date(item.dateConsultation);

    const cle = `${date.getFullYear()}-${String(
      date.getMonth() + 1
    ).padStart(2, "0")}`;

    if (resultats.has(cle)) {
      resultats.set(cle, (resultats.get(cle) ?? 0) + 1);
    }
  });

  return Array.from(resultats.entries()).map(([cle, total]) => {
    const [annee, mois] = cle.split("-").map(Number);

    const nomMois = new Date(annee, mois - 1, 1)
      .toLocaleDateString("fr-FR", { month: "short" });

    return {
      mois: `${nomMois} ${annee}`,
      total,
    };
  });
}

export default function RapportsPage() {
  const [rapports, setRapports] = useState<Rapports>(rapportVide);
  const [debut, setDebut] = useState("");
  const [fin, setFin] = useState(dateLocale());
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");

  const chargerRapports = useCallback(async () => {
    setChargement(true);
    setErreur("");

    try {
      const params = new URLSearchParams();

      if (debut) params.set("debut", debut);
      if (fin) params.set("fin", fin);

      const response = await fetch(
        `/api/infirmier/rapports?${params.toString()}`,
        { cache: "no-store" }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Impossible de charger vos rapports."
        );
      }

      setRapports(data);
    } catch (error) {
      setErreur(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue."
      );
    } finally {
      setChargement(false);
    }
  }, [debut, fin]);

  useEffect(() => {
    void chargerRapports();
  }, [chargerRapports]);

  function reinitialiserPeriode() {
    setDebut("");
    setFin(dateLocale());
  }

  const donneesConsultations = creerDonneesMensuelles(
    rapports.consultations.parDate,
    debut,
    fin
  );

  const maximumConsultations = Math.max(
    1,
    ...donneesConsultations.map((item) => item.total)
  );

  const totalSexe = rapports.beneficiaires.parSexe.reduce(
    (somme, item) => somme + item.total,
    0
  );

  const maximumCas = Math.max(
    1,
    ...rapports.casSanitaires.parStatut.map((item) => item.total)
  );

  const maximumRendezVous = Math.max(
    1,
    ...rapports.rendezVous.parStatut.map((item) => item.total)
  );

  const dateGeneration = formaterDate(new Date());

  return (
    <main className={styles.page}>
      <header className={styles.entete}>
        <div>
          <p className={styles.surTitre}>ESPACE INFIRMIER</p>
          <h1>Gestion des rapports</h1>
          <p className={styles.description}>
            Consultez les statistiques et les activités de votre espace sanitaire.
          </p>
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.boutonImprimer}
            onClick={() => window.print()}
          >
            <span aria-hidden="true">▣</span>
            Imprimer
          </button>

          <button
            type="button"
            className={styles.boutonActualiser}
            onClick={() => void chargerRapports()}
            disabled={chargement}
          >
            <span aria-hidden="true">↻</span>
            Actualiser
          </button>
        </div>
      </header>

      <section className={styles.filtres}>
        <div className={styles.filtresTitre}>
          <h2>Période du rapport</h2>
          <p>
            Sélectionnez les dates pour actualiser vos statistiques.
          </p>
        </div>

        <div className={styles.formulaireFiltre}>
          <div className={styles.champ}>
            <label htmlFor="debut">Date de début</label>
            <input
              type="date"
              id="debut"
              value={debut}
              max={fin || undefined}
              onChange={(event) => setDebut(event.target.value)}
            />
          </div>

          <div className={styles.champ}>
            <label htmlFor="fin">Date de fin</label>
            <input
              type="date"
              id="fin"
              value={fin}
              min={debut || undefined}
              max={dateLocale()}
              onChange={(event) => setFin(event.target.value)}
            />
          </div>

          <button
            type="button"
            className={styles.boutonFiltrer}
            onClick={() => void chargerRapports()}
            disabled={chargement}
          >
            Appliquer
          </button>

          <button
            type="button"
            className={styles.boutonReinitialiser}
            onClick={reinitialiserPeriode}
          >
            Réinitialiser
          </button>
        </div>

        <p className={styles.periode}>
          Période affichée :{" "}
          {debut ? formaterDateTexte(debut) : "Depuis le début"} au{" "}
          {fin ? formaterDateTexte(fin) : "Aujourd'hui"}
        </p>
      </section>

      {erreur && (
        <div className={styles.erreur} role="alert">
          {erreur}
        </div>
      )}

      <section className={styles.cartes}>
        <article className={styles.carte}>
          <div className={styles.carteEntete}>
            <span>Bénéficiaires actifs</span>
            <span className={styles.icone} aria-hidden="true">♡</span>
          </div>
          <strong>{chargement ? "..." : rapports.beneficiaires.actifs}</strong>
          <p>
            Sur {rapports.beneficiaires.total} bénéficiaire(s) enregistré(s)
          </p>
        </article>

        <article className={styles.carte}>
          <div className={styles.carteEntete}>
            <span>Nouveaux bénéficiaires</span>
            <span className={styles.icone} aria-hidden="true">＋</span>
          </div>
          <strong>{chargement ? "..." : rapports.beneficiaires.nouveaux}</strong>
          <p>Enregistrés pendant la période</p>
        </article>

        <article className={styles.carte}>
          <div className={styles.carteEntete}>
            <span>Consultations</span>
            <span className={styles.icone} aria-hidden="true">✓</span>
          </div>
          <strong>{chargement ? "..." : rapports.consultations.total}</strong>
          <p>Consultations pendant la période</p>
        </article>

        <article className={styles.carte}>
          <div className={styles.carteEntete}>
            <span>Cas sanitaires</span>
            <span className={styles.icone} aria-hidden="true">♡</span>
          </div>
          <strong>{chargement ? "..." : rapports.casSanitaires.total}</strong>
          <p>Cas ouverts pendant la période</p>
        </article>

        <article className={styles.carte}>
          <div className={styles.carteEntete}>
            <span>Rendez-vous</span>
            <span className={styles.icone} aria-hidden="true">▦</span>
          </div>
          <strong>{chargement ? "..." : rapports.rendezVous.total}</strong>
          <p>Rendez-vous pendant la période</p>
        </article>

        <article className={styles.carte}>
          <div className={styles.carteEntete}>
            <span>Dépenses de traitements</span>
            <span className={styles.icone}>Ar</span>
          </div>
          <strong className={styles.montant}>
            {chargement
              ? "..."
              : formaterMontant(rapports.traitements.depensesEnregistrees)}
          </strong>
          <p>
            {rapports.traitements.total} traitement(s) commencé(s) pendant la période
          </p>
        </article>
      </section>

      <section className={styles.grilleRapports}>
        <article className={styles.section}>
          <div className={styles.sectionEntete}>
            <div>
              <h2>Évolution des consultations</h2>
              <p>Nombre de consultations par mois</p>
            </div>
            <span className={styles.totalSection}>
              {chargement ? "..." : rapports.consultations.total}
            </span>
          </div>

          {chargement ? (
            <p className={styles.vide}>Chargement des données...</p>
          ) : donneesConsultations.length === 0 ? (
            <p className={styles.vide}>Aucune donnée disponible.</p>
          ) : (
            <div className={styles.graphique}>
              {donneesConsultations.map((item) => (
                <div className={styles.barreItem} key={item.mois}>
                  <div className={styles.barreValeur}>
                    {item.total}
                  </div>
                  <div className={styles.barreFond}>
                    <div
                      className={styles.barreConsultation}
                      style={{
                        height: `${Math.max(
                          0,
                          (item.total / maximumConsultations) * 100
                        )}%`,
                      }}
                    />
                  </div>
                  <span className={styles.barreLabel}>
                    {item.mois}
                  </span>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className={styles.section}>
          <div className={styles.sectionEntete}>
            <div>
              <h2>Répartition par sexe</h2>
              <p>Vos bénéficiaires enregistrés</p>
            </div>
            <span className={styles.totalSection}>
              {chargement ? "..." : totalSexe}
            </span>
          </div>

          {chargement ? (
            <p className={styles.vide}>Chargement des données...</p>
          ) : (
            <div className={styles.listeStatistiques}>
              {rapports.beneficiaires.parSexe.map((item) => {
                const part = pourcentage(item.total, totalSexe);

                return (
                  <div className={styles.statistique} key={item.sexe}>
                    <div className={styles.statistiqueEntete}>
                      <span>{libelleSexe(item.sexe)}</span>
                      <strong>
                        {item.total} ({part} %)
                      </strong>
                    </div>
                    <div className={styles.piste}>
                      <div
                        className={styles.remplissageSexe}
                        style={{ width: `${part}%` }}
                      />
                    </div>
                  </div>
                );
              })}

              {rapports.beneficiaires.parSexe.length === 0 && (
                <p className={styles.vide}>
                  Aucun bénéficiaire enregistré.
                </p>
              )}
            </div>
          )}
        </article>

        <article className={styles.section}>
          <div className={styles.sectionEntete}>
            <div>
              <h2>État des cas sanitaires</h2>
              <p>Répartition selon le statut</p>
            </div>
            <span className={styles.totalSection}>
              {chargement ? "..." : rapports.casSanitaires.total}
            </span>
          </div>

          {chargement ? (
            <p className={styles.vide}>Chargement des données...</p>
          ) : (
            <div className={styles.listeStatistiques}>
              {["NOUVEAU", "EN_COURS", "RESOLU", "FERME"].map((statut) => {
                const ligne = rapports.casSanitaires.parStatut.find(
                  (item) => item.statut === statut
                );
                const total = ligne?.total ?? 0;
                const part = pourcentage(total, maximumCas);

                return (
                  <div className={styles.statistique} key={statut}>
                    <div className={styles.statistiqueEntete}>
                      <span>{libelleStatutCas(statut)}</span>
                      <strong>{total}</strong>
                    </div>
                    <div className={styles.piste}>
                      <div
                        className={styles.remplissageCas}
                        style={{ width: `${part}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </article>

        <article className={styles.section}>
          <div className={styles.sectionEntete}>
            <div>
              <h2>État des rendez-vous</h2>
              <p>Répartition selon le statut</p>
            </div>
            <span className={styles.totalSection}>
              {chargement ? "..." : rapports.rendezVous.total}
            </span>
          </div>

          {chargement ? (
            <p className={styles.vide}>Chargement des données...</p>
          ) : (
            <div className={styles.listeStatistiques}>
              {["PLANIFIE", "EFFECTUE", "ANNULE"].map((statut) => {
                const ligne = rapports.rendezVous.parStatut.find(
                  (item) => item.statut === statut
                );
                const total = ligne?.total ?? 0;
                const part = pourcentage(total, maximumRendezVous);

                return (
                  <div className={styles.statistique} key={statut}>
                    <div className={styles.statistiqueEntete}>
                      <span>{libelleStatutRendezVous(statut)}</span>
                      <strong>{total}</strong>
                    </div>
                    <div className={styles.piste}>
                      <div
                        className={styles.remplissageRendezVous}
                        style={{ width: `${part}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </article>
      </section>

      <section className={styles.resumeActivite}>
        <div>
          <h2>Autres activités</h2>
          <p>Résumé des mesures et traitements enregistrés pendant la période.</p>
        </div>

        <div className={styles.resumeGrille}>
          <div className={styles.resumeItem}>
            <span>Constantes mesurées</span>
            <strong>{chargement ? "..." : rapports.constantes.total}</strong>
          </div>
          <div className={styles.resumeItem}>
            <span>Traitements enregistrés</span>
            <strong>{chargement ? "..." : rapports.traitements.total}</strong>
          </div>
          <div className={styles.resumeItem}>
            <span>Traitements actifs</span>
            <strong>{chargement ? "..." : rapports.traitements.actifs}</strong>
          </div>
          <div className={styles.resumeItem}>
            <span>Traitements terminés</span>
            <strong>{chargement ? "..." : rapports.traitements.termines}</strong>
          </div>
        </div>
      </section>

      <footer className={styles.pied}>
        Rapport généré le {dateGeneration}.
      </footer>
    </main>
  );
}