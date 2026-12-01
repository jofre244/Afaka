
import { prisma } from "@/lib/prisma";
import styles from "./rapports.module.css";
import BoutonImprimer from "./BoutonImprimer";

export const dynamic = "force-dynamic";

type SearchParams = {
  debut?: string;
  fin?: string;
};

function estDateValide(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;

  const date = new Date(`${value}T00:00:00`);
  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
}


function formaterDate(date: Date) {
  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formaterDateInput(date: Date) {
  const annee = date.getFullYear();
  const mois = String(date.getMonth() + 1).padStart(2, "0");
  const jour = String(date.getDate()).padStart(2, "0");

  return `${annee}-${mois}-${jour}`;
}


function formaterMontant(value: number) {
  return `${new Intl.NumberFormat("fr-FR", {
    maximumFractionDigits: 0,
  }).format(value)} Ar`;
}

function pourcentage(valeur: number, total: number) {
  if (total === 0) return 0;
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

export default async function RapportsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;

  const aujourdHui = new Date();
  const debutMois = new Date(
    aujourdHui.getFullYear(),
    aujourdHui.getMonth(),
    1
  );

  const debutTexte = estDateValide(params.debut)
    ? params.debut!
    : formaterDateInput(debutMois);

  const finTexte = estDateValide(params.fin)
    ? params.fin!
    : formaterDateInput(aujourdHui);

  let debut = new Date(`${debutTexte}T00:00:00`);
  let fin = new Date(`${finTexte}T23:59:59.999`);

  if (debut > fin) {
    const ancienneDebut = debut;
    debut = new Date(`${finTexte}T00:00:00`);
    fin = new Date(`${debutTexte}T23:59:59.999`);
  }

  const dateDebut = formaterDateInput(debut);
const dateFin = formaterDateInput(fin);

  const periode = {
    gte: debut,
    lte: fin,
  };

  const [
    totalBeneficiaires,
    nouveauxBeneficiaires,
    totalConsultations,
    consultations,
    casParStatut,
    rendezVousParStatut,
    traitements,
    beneficiairesParSexe,
  ] = await Promise.all([
    prisma.beneficiaire.count({
      where: { statut: "ACTIF" },
    }),

    prisma.beneficiaire.count({
      where: { createdAt: periode },
    }),

    prisma.consultation.count({
      where: { dateConsultation: periode },
    }),

    prisma.consultation.findMany({
      where: { dateConsultation: periode },
      select: { dateConsultation: true },
      orderBy: { dateConsultation: "asc" },
    }),

    prisma.casSanitaire.groupBy({
      by: ["statut"],
      where: { dateOuverture: periode },
      _count: { _all: true },
    }),

    prisma.rendezVous.groupBy({
      by: ["statut"],
      where: { dateHeure: periode },
      _count: { _all: true },
    }),

    prisma.traitement.aggregate({
      where: { dateDebut: periode },
      _count: { _all: true },
      _sum: { prixTotal: true },
    }),

    prisma.beneficiaire.groupBy({
      by: ["sexe"],
      _count: { _all: true },
    }),
  ]);

  const totalCas = casParStatut.reduce(
    (total, item) => total + item._count._all,
    0
  );

  const totalRendezVous = rendezVousParStatut.reduce(
    (total, item) => total + item._count._all,
    0
  );

  const depensesTraitements = Number(
    traitements._sum.prixTotal ?? 0
  );

  const totalTraitements = traitements._count._all;

  // Préparation des consultations par mois
  const consultationsParMois = new Map<string, number>();

  const curseur = new Date(
    debut.getFullYear(),
    debut.getMonth(),
    1
  );

  const dernierMois = new Date(
    fin.getFullYear(),
    fin.getMonth(),
    1
  );

  while (curseur <= dernierMois) {
    const cle = `${curseur.getFullYear()}-${String(
      curseur.getMonth() + 1
    ).padStart(2, "0")}`;

    consultationsParMois.set(cle, 0);
    curseur.setMonth(curseur.getMonth() + 1);
  }

  consultations.forEach((consultation) => {
    const date = consultation.dateConsultation;

    const cle = `${date.getFullYear()}-${String(
      date.getMonth() + 1
    ).padStart(2, "0")}`;

    consultationsParMois.set(
      cle,
      (consultationsParMois.get(cle) ?? 0) + 1
    );
  });

  const donneesConsultations = Array.from(
    consultationsParMois.entries()
  ).map(([mois, total]) => {
    const [annee, numeroMois] = mois.split("-").map(Number);

    const nomMois = new Date(annee, numeroMois - 1, 1)
      .toLocaleDateString("fr-FR", { month: "short" });

    return {
      mois: `${nomMois} ${annee}`,
      total,
    };
  });

  const maximumConsultations = Math.max(
    1,
    ...donneesConsultations.map((item) => item.total)
  );

  const maximumSexe = Math.max(
    1,
    ...beneficiairesParSexe.map((item) => item._count._all)
  );

  const maximumCas = Math.max(
    1,
    ...casParStatut.map((item) => item._count._all)
  );

  const maximumRendezVous = Math.max(
    1,
    ...rendezVousParStatut.map((item) => item._count._all)
  );

  return (
    <main className={styles.page}>
      <header className={styles.entete}>
        <div>
          <p className={styles.surTitre}>ESPACE ADMINISTRATEUR</p>
          <h1>Gestion des rapports</h1>
          <p className={styles.description}>
            Consultez les statistiques et les activités sanitaires.
          </p>
        </div>

        <div className={styles.actions}>
          <BoutonImprimer />
        </div>
      </header>

      <section className={styles.filtres}>
        <div className={styles.filtresTitre}>
          <h2>Période du rapport</h2>
          <p>
            Sélectionnez les dates pour actualiser les statistiques.
          </p>
        </div>

        <form method="GET" className={styles.formulaireFiltre}>
          <div className={styles.champ}>
            <label htmlFor="debut">Date de début</label>
            <input
              type="date"
              id="debut"
              name="debut"
              defaultValue={dateDebut}
              required
            />
          </div>

          <div className={styles.champ}>
            <label htmlFor="fin">Date de fin</label>
            <input
              type="date"
              id="fin"
              name="fin"
              defaultValue={dateFin}
              required
            />
          </div>

          <button type="submit" className={styles.boutonFiltrer}>
            Appliquer
          </button>
        </form>

        <p className={styles.periode}>
          Période affichée : du {formaterDate(debut)} au {formaterDate(fin)}
        </p>
      </section>

      <section className={styles.cartes}>
        <article className={styles.carte}>
          <div className={styles.carteEntete}>
            <span>Bénéficiaires actifs</span>
            <span className={styles.icone}>♙</span>
          </div>
          <strong>{totalBeneficiaires}</strong>
          <p>Nombre total de bénéficiaires actifs</p>
        </article>

        <article className={styles.carte}>
          <div className={styles.carteEntete}>
            <span>Nouveaux bénéficiaires</span>
            <span className={styles.icone}>＋</span>
          </div>
          <strong>{nouveauxBeneficiaires}</strong>
          <p>Enregistrés pendant la période</p>
        </article>

        <article className={styles.carte}>
          <div className={styles.carteEntete}>
            <span>Consultations</span>
            <span className={styles.icone}>✚</span>
          </div>
          <strong>{totalConsultations}</strong>
          <p>Consultations pendant la période</p>
        </article>

        <article className={styles.carte}>
          <div className={styles.carteEntete}>
            <span>Cas sanitaires</span>
            <span className={styles.icone}>♡</span>
          </div>
          <strong>{totalCas}</strong>
          <p>Cas ouverts pendant la période</p>
        </article>

        <article className={styles.carte}>
          <div className={styles.carteEntete}>
            <span>Rendez-vous</span>
            <span className={styles.icone}>▦</span>
          </div>
          <strong>{totalRendezVous}</strong>
          <p>Rendez-vous pendant la période</p>
        </article>

        <article className={styles.carte}>
          <div className={styles.carteEntete}>
            <span>Dépenses de traitements</span>
            <span className={styles.icone}>Ar</span>
          </div>
          <strong className={styles.montant}>
            {formaterMontant(depensesTraitements)}
          </strong>
          <p>{totalTraitements} traitement(s) commencé(s) pendant la période</p>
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
              {totalConsultations}
            </span>
          </div>

          {donneesConsultations.length === 0 ? (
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
                          4,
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
              <p>Ensemble des bénéficiaires enregistrés</p>
            </div>
          </div>

          <div className={styles.listeStatistiques}>
            {beneficiairesParSexe.map((item) => {
              const total = item._count._all;
              const part = pourcentage(
                total,
                beneficiairesParSexe.reduce(
                  (somme, ligne) => somme + ligne._count._all,
                  0
                )
              );

              return (
                <div className={styles.statistique} key={item.sexe}>
                  <div className={styles.statistiqueEntete}>
                    <span>{libelleSexe(item.sexe)}</span>
                    <strong>{total} ({part} %)</strong>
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

            {beneficiairesParSexe.length === 0 && (
              <p className={styles.vide}>Aucun bénéficiaire enregistré.</p>
            )}
          </div>
        </article>

        <article className={styles.section}>
          <div className={styles.sectionEntete}>
            <div>
              <h2>État des cas sanitaires</h2>
              <p>Répartition selon le statut</p>
            </div>
            <span className={styles.totalSection}>{totalCas}</span>
          </div>

          <div className={styles.listeStatistiques}>
            {["NOUVEAU", "EN_COURS", "RESOLU", "FERME"].map((statut) => {
              const ligne = casParStatut.find(
                (item) => item.statut === statut
              );
              const total = ligne?._count._all ?? 0;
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
        </article>

        <article className={styles.section}>
          <div className={styles.sectionEntete}>
            <div>
              <h2>État des rendez-vous</h2>
              <p>Répartition selon le statut</p>
            </div>
            <span className={styles.totalSection}>
              {totalRendezVous}
            </span>
          </div>

          <div className={styles.listeStatistiques}>
            {["PLANIFIE", "EFFECTUE", "ANNULE"].map((statut) => {
              const ligne = rendezVousParStatut.find(
                (item) => item.statut === statut
              );
              const total = ligne?._count._all ?? 0;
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
        </article>
      </section>

      <footer className={styles.pied}>
        Rapport généré le {formaterDate(aujourdHui)}.
      </footer>
    </main>
  );
}