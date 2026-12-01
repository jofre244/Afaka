
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import BeneficiaireAutocomplete from "@/components/BeneficiaireAutocomplete";
import styles from "./rendez-vous.module.css";
import Icone from "../../infirmier/Icone";

type Beneficiaire = {
  id: number;
  numeroDossier: string;
  nom: string;
  prenom: string;
  classe: string | null;
  statut: "ACTIF" | "INACTIF";
};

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

type Formulaire = {
  beneficiaireId: string;
  dateHeure: string;
  motif: string;
  observations: string;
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
  dateHeure: dateLocalePourChamp(),
  motif: "",
  observations: "",
});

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

export default function RendezVousPage() {
  const [beneficiaires, setBeneficiaires] = useState<Beneficiaire[]>([]);
  const [rendezVous, setRendezVous] = useState<RendezVous[]>([]);
  const [formulaire, setFormulaire] = useState<Formulaire>(formulaireVide());

  const [recherche, setRecherche] = useState("");
  const [chargement, setChargement] = useState(true);
  const [enregistrement, setEnregistrement] = useState(false);

  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");

  const [formulaireOuvert, setFormulaireOuvert] = useState(false);
  const [rendezVousSelectionne, setRendezVousSelectionne] =
    useState<RendezVous | null>(null);
  const [detail, setDetail] = useState<RendezVous | null>(null);

  const chargerDonnees = useCallback(async () => {
    setChargement(true);
    setErreur("");

    try {
      const [repBeneficiaires, repRendezVous] = await Promise.all([
       fetch("/api/stagiaire/beneficiaires", {
  cache: "no-store",
}),
        fetch(
          `/api/infirmier/rendez-vous?recherche=${encodeURIComponent(recherche)}`,
          { cache: "no-store" }
        ),
      ]);

      const dataBeneficiaires = await repBeneficiaires.json();
      const dataRendezVous = await repRendezVous.json();

      if (!repBeneficiaires.ok) {
        throw new Error(
          dataBeneficiaires.message ||
            "Impossible de charger les bénéficiaires."
        );
      }

      if (!repRendezVous.ok) {
        throw new Error(
          dataRendezVous.message ||
            "Impossible de charger les rendez-vous."
        );
      }

      setBeneficiaires(
        (dataBeneficiaires.beneficiaires ?? []).filter(
          (b: Beneficiaire) => b.statut === "ACTIF"
        )
      );

      setRendezVous(dataRendezVous.rendezVous ?? []);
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
    setRendezVousSelectionne(null);
    setFormulaire(formulaireVide());
    setErreur("");
    setMessage("");
    setFormulaireOuvert(true);
  }

  function ouvrirModification(item: RendezVous) {
    setRendezVousSelectionne(item);

    const date = new Date(item.dateHeure);
    const decalage = date.getTimezoneOffset() * 60000;
    const dateLocale = new Date(date.getTime() - decalage)
      .toISOString()
      .slice(0, 16);

    setFormulaire({
      beneficiaireId: String(item.beneficiaireId),
      dateHeure: dateLocale,
      motif: item.motif,
      observations: item.observations ?? "",
    });

    setErreur("");
    setMessage("");
    setDetail(null);
    setFormulaireOuvert(true);
  }

  function fermerFormulaire() {
    if (!enregistrement) {
      setFormulaireOuvert(false);
      setRendezVousSelectionne(null);
    }
  }

  async function enregistrerRendezVous(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErreur("");
    setMessage("");

    if (
      !formulaire.beneficiaireId ||
      !formulaire.motif.trim() ||
      !formulaire.dateHeure
    ) {
      setErreur(
        "Veuillez sélectionner un bénéficiaire, saisir une date et un motif."
      );
      return;
    }

    setEnregistrement(true);

    try {
      const modification = rendezVousSelectionne !== null;

      const response = await fetch("/api/infirmier/rendez-vous", {
        method: modification ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...(modification ? { id: rendezVousSelectionne.id } : {}),
          ...formulaire,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Impossible d'enregistrer le rendez-vous."
        );
      }

      setMessage(
        modification
          ? "Le rendez-vous a été modifié avec succès."
          : "Le rendez-vous a été enregistré avec succès."
      );

      setFormulaireOuvert(false);
      setRendezVousSelectionne(null);
      setFormulaire(formulaireVide());

      await chargerDonnees();
    } catch (e) {
      setErreur(
        e instanceof Error ? e.message : "Une erreur est survenue."
      );
    } finally {
      setEnregistrement(false);
    }
  }

  async function modifierStatut(id: number, statut: Statut) {
    setErreur("");
    setMessage("");

    try {
      const response = await fetch("/api/infirmier/rendez-vous", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id, statut }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Impossible de modifier le statut."
        );
      }

      setMessage("Le statut du rendez-vous a été modifié.");
      setDetail(null);

      await chargerDonnees();
    } catch (e) {
      setErreur(
        e instanceof Error ? e.message : "Une erreur est survenue."
      );
    }
  }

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
<p className={styles.surtitre}>ESPACE STAGIAIRE</p>
          <h1>Rendez-vous</h1>
          <p className={styles.description}>
            Organisez et suivez les rendez-vous des bénéficiaires.
          </p>
        </div>

        <button
          type="button"
          className={styles.boutonPrincipal}
          onClick={ouvrirFormulaire}
        >
          <span>＋</span> Nouveau rendez-vous
        </button>
      </section>

      <section className={styles.resume}>
        <article className={styles.resumeCarte}>
<div className={styles.resumeIcone}>
  <Icone nom="rendezvous" taille={25} />
</div>
          <div>
            <p>Total des rendez-vous</p>
            <strong>{rendezVous.length}</strong>
          </div>
        </article>

        <article className={styles.resumeCarte}>
 <div className={styles.resumeIcone}>
  <Icone nom="rendezvous" taille={25} />
</div>
          <div>
            <p>Planifiés</p>
            <strong>{nombrePlanifies}</strong>
          </div>
        </article>

        <article className={styles.resumeCarte}>
 <div className={styles.resumeIcone}>
  <Icone nom="rendezvous" taille={25} />
</div>
          <div>
            <p>Effectués</p>
            <strong>{nombreEffectues}</strong>
          </div>
        </article>

        <article className={styles.resumeCarte}>
  <div className={styles.resumeIcone}>
  <Icone nom="rendezvous" taille={25} />
</div>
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

        {erreur && !formulaireOuvert && (
          <p className={styles.erreur}>{erreur}</p>
        )}

        {message && (
          <p className={styles.succes}>{message}</p>
        )}

        {chargement ? (
          <div className={styles.etatVide}>
            Chargement des rendez-vous...
          </div>
        ) : rendezVous.length === 0 ? (
          <div className={styles.etatVide}>
<div className={styles.resumeIcone}>
  <Icone nom="rendezvous" taille={25} />
</div>
            <h3>Aucun rendez-vous trouvé</h3>
            <p>
              {recherche
                ? "Aucun résultat ne correspond à votre recherche."
                : "Vous pouvez ajouter votre premier rendez-vous."}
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

                    <td className={styles.motif}>
                      {item.motif}
                    </td>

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
                      <div className={styles.actions}>
                        <button
                          type="button"
                          className={styles.boutonDetails}
                          onClick={() => setDetail(item)}
                          title="Voir les détails"
                        >
                          Détails
                        </button>

                        <button
                          type="button"
                          className={styles.boutonModifier}
                          onClick={() => ouvrirModification(item)}
                          title="Modifier"
                        >
                          ✎
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {formulaireOuvert && (
        <div className={styles.overlay}>
          <section className={styles.modal}>
            <header className={styles.modalEntete}>
              <div className={styles.modalIcone}>
  <Icone nom="rendezvous" taille={25} />
</div>
              <div>
                <h2 className={styles.modalTitre}>
                  {rendezVousSelectionne
                    ? "Modifier le rendez-vous"
                    : "Nouveau rendez-vous"}
                </h2>
                <p>Complétez les informations ci-dessous.</p>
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
            </header>

            <form
              className={styles.formulaire}
              onSubmit={enregistrerRendezVous}
            >
              <div className={styles.modalCorps}>
                {erreur && (
                  <p className={styles.erreur}>{erreur}</p>
                )}

     <label>
  Bénéficiaire <span>*</span>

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

                <label>
                  Date et heure du rendez-vous <span>*</span>
                  <input
                    type="datetime-local"
                    value={formulaire.dateHeure}
                    onChange={(event) =>
                      modifierChamp("dateHeure", event.target.value)
                    }
                    required
                  />
                </label>

                <label>
                  Motif du rendez-vous <span>*</span>
                  <textarea
                    value={formulaire.motif}
                    onChange={(event) =>
                      modifierChamp("motif", event.target.value)
                    }
                    placeholder="Exemple : Consultation de suivi, contrôle médical..."
                    rows={3}
                    maxLength={5000}
                    required
                  />
                </label>

                <label>
                  Observations
                  <textarea
                    value={formulaire.observations}
                    onChange={(event) =>
                      modifierChamp("observations", event.target.value)
                    }
                    placeholder="Ajouter des informations complémentaires..."
                    rows={3}
                    maxLength={5000}
                  />
                </label>
              </div>

              <footer className={styles.modalPied}>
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
                    : rendezVousSelectionne
                      ? "Enregistrer les modifications"
                      : "Enregistrer"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {detail && (
        <div className={styles.overlay}>
          <section className={styles.modal}>
            <header className={styles.modalEntete}>
              <div className={styles.modalIcone}>
  <Icone nom="rendezvous" taille={25} />
</div>
              <div>
                <h2 className={styles.modalTitre}>
                  Détails du rendez-vous
                </h2>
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

              <div className={styles.changementStatut}>
                <strong>Modifier le statut</strong>

                <div className={styles.boutonsStatut}>
                  <button
                    type="button"
                    onClick={() => modifierStatut(detail.id, "PLANIFIE")}
                    disabled={detail.statut === "PLANIFIE"}
                  >
                    Planifié
                  </button>

                  <button
                    type="button"
                    onClick={() => modifierStatut(detail.id, "EFFECTUE")}
                    disabled={detail.statut === "EFFECTUE"}
                  >
                    Effectué
                  </button>

                  <button
                    type="button"
                    onClick={() => modifierStatut(detail.id, "ANNULE")}
                    disabled={detail.statut === "ANNULE"}
                  >
                    Annulé
                  </button>
                </div>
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

              <button
                type="button"
                className={styles.boutonPrincipal}
                onClick={() => ouvrirModification(detail)}
              >
                Modifier
              </button>
            </footer>
          </section>
        </div>
      )}
    </main>
  );
}