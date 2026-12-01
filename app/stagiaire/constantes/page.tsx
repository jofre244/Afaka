
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import BeneficiaireAutocomplete from "@/components/BeneficiaireAutocomplete";
import Icone from "../../infirmier/Icone";
import styles from "./constantes.module.css";

type Beneficiaire = {
  id: number;
  numeroDossier: string;
  nom: string;
  prenom: string;
  classe: string | null;
  statut: "ACTIF" | "INACTIF";
};

type Constante = {
  id: number;
  beneficiaireId: number | null;
  temperature: number | null;
  tensionArterielle: string | null;
  frequenceCardiaque: number | null;
  frequenceRespiratoire: number | null;
  saturationOxygene: number | null;
  poids: number | null;
  taille: number | null;
  observations: string | null;
  dateMesure: string;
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
  dateMesure: string;
  temperature: string;
  tensionArterielle: string;
  frequenceCardiaque: string;
  frequenceRespiratoire: string;
  saturationOxygene: string;
  poids: string;
  taille: string;
  observations: string;
};

function dateLocale() {
  const maintenant = new Date();
  const decalage = maintenant.getTimezoneOffset() * 60000;

  return new Date(maintenant.getTime() - decalage)
    .toISOString()
    .slice(0, 16);
}

function formulaireVide(): Formulaire {
  return {
    beneficiaireId: "",
    dateMesure: dateLocale(),
    temperature: "",
    tensionArterielle: "",
    frequenceCardiaque: "",
    frequenceRespiratoire: "",
    saturationOxygene: "",
    poids: "",
    taille: "",
    observations: "",
  };
}

function afficherDate(date: string) {
  return new Date(date).toLocaleString("fr-FR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export default function ConstantesPage() {
  const [beneficiaires, setBeneficiaires] = useState<Beneficiaire[]>([]);
  const [constantes, setConstantes] = useState<Constante[]>([]);
  const [recherche, setRecherche] = useState("");
  const [formulaire, setFormulaire] = useState<Formulaire>(formulaireVide());
  const [modalOuverte, setModalOuverte] = useState(false);
  const [chargement, setChargement] = useState(true);
  const [enregistrement, setEnregistrement] = useState(false);
  const [erreur, setErreur] = useState("");
  const [succes, setSucces] = useState("");

  const chargerDonnees = useCallback(async (terme: string) => {
    setChargement(true);
    setErreur("");

    try {
      const [repBeneficiaires, repConstantes] = await Promise.all([
        fetch("/api/stagiaire/beneficiaires", {
          cache: "no-store",
        }),
        fetch(
          `/api/stagiaire/constantes?recherche=${encodeURIComponent(terme)}`,
          { cache: "no-store" }
        ),
      ]);

      const dataBeneficiaires = await repBeneficiaires.json();
      const dataConstantes = await repConstantes.json();

      if (!repBeneficiaires.ok) {
        throw new Error(
          dataBeneficiaires.message ||
            "Impossible de charger les bénéficiaires."
        );
      }

      if (!repConstantes.ok) {
        throw new Error(
          dataConstantes.message || "Impossible de charger les constantes."
        );
      }

      setBeneficiaires(
        (dataBeneficiaires.beneficiaires ?? []).filter(
          (b: Beneficiaire) => b.statut === "ACTIF"
        )
      );

      setConstantes(dataConstantes.constantes ?? []);
    } catch (error) {
      setErreur(
        error instanceof Error ? error.message : "Une erreur est survenue."
      );
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => {
    const temporisation = window.setTimeout(() => {
      void chargerDonnees(recherche);
    }, 250);

    return () => window.clearTimeout(temporisation);
  }, [recherche, chargerDonnees]);

  function modifierChamp(champ: keyof Formulaire, valeur: string) {
    setFormulaire((precedent) => ({
      ...precedent,
      [champ]: valeur,
    }));
  }

  function ouvrirFormulaire() {
    setFormulaire(formulaireVide());
    setErreur("");
    setSucces("");
    setModalOuverte(true);
  }

  function fermerFormulaire() {
    if (!enregistrement) {
      setModalOuverte(false);
    }
  }

  async function enregistrerConstante(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErreur("");
    setSucces("");

    if (!formulaire.beneficiaireId) {
      setErreur("Veuillez sélectionner un bénéficiaire.");
      return;
    }

    const auMoinsUneMesure = [
      formulaire.temperature,
      formulaire.tensionArterielle,
      formulaire.frequenceCardiaque,
      formulaire.frequenceRespiratoire,
      formulaire.saturationOxygene,
      formulaire.poids,
      formulaire.taille,
      formulaire.observations,
    ].some((valeur) => valeur.trim() !== "");

    if (!auMoinsUneMesure) {
      setErreur("Veuillez saisir au moins une mesure.");
      return;
    }

    setEnregistrement(true);

    try {
      const response = await fetch("/api/stagiaire/constantes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formulaire),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "L'enregistrement a échoué.");
      }

      setModalOuverte(false);
      setFormulaire(formulaireVide());
      setSucces("Constantes enregistrées avec succès.");
      setRecherche("");

      await chargerDonnees("");
    } catch (error) {
      setErreur(
        error instanceof Error ? error.message : "Une erreur est survenue."
      );
    } finally {
      setEnregistrement(false);
    }
  }

  return (
    <div className={styles.page}>
      <section className={styles.introduction}>
        <div>
          <span className={styles.surtitre}>ESPACE STAGIAIRE</span>
          <h2>Gestion des constantes</h2>
          <p>
            Enregistrez les mesures et suivez l'évolution des bénéficiaires.
          </p>
        </div>

        <button
          className={styles.boutonPrincipal}
          type="button"
          onClick={ouvrirFormulaire}
        >
          <Icone nom="constantes" taille={19} />
          Nouvelle constante
        </button>
      </section>

      <section className={styles.resume}>
        <div className={styles.resumeIcone}>
          <Icone nom="constantes" taille={25} />
        </div>

        <div>
          <span>Total affiché</span>
          <strong>{constantes.length}</strong>
          <small>
            {recherche.trim()
              ? "Résultat(s) de recherche"
              : "Mesure(s) enregistrée(s)"}
          </small>
        </div>
      </section>

      <section className={styles.liste}>
        <div className={styles.listeEntete}>
          <div>
            <h3>Historique des constantes</h3>
            <p>Recherche par nom du bénéficiaire.</p>
          </div>

          <label className={styles.recherche}>
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              placeholder="Rechercher..."
              value={recherche}
              onChange={(event) => setRecherche(event.target.value)}
            />
          </label>
        </div>

        {succes && <div className={styles.succes}>{succes}</div>}

        {erreur && !modalOuverte && (
          <div className={styles.erreur}>{erreur}</div>
        )}

        {chargement ? (
          <div className={styles.etatVide}>
            Chargement des constantes...
          </div>
        ) : constantes.length === 0 ? (
          <div className={styles.etatVide}>
            <div className={styles.videIcone}>
              <Icone nom="constantes" taille={32} />
            </div>

            <strong>Aucune mesure trouvée</strong>

            <p>
              {recherche
                ? "Essayez un autre terme de recherche."
                : "Vous pouvez commencer par enregistrer une mesure."}
            </p>
          </div>
        ) : (
          <div className={styles.tableConteneur}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Bénéficiaire</th>
                  <th>Température</th>
                  <th>Tension artérielle</th>
                  <th>Fréquence cardiaque</th>
                  <th>Fréquence respiratoire</th>
                  <th>Saturation O₂</th>
                  <th>Poids</th>
                  <th>Taille</th>
                  <th>Observations</th>
                </tr>
              </thead>

              <tbody>
                {constantes.map((constante) => {
                  const beneficiaire = constante.beneficiaire;

                  return (
                    <tr key={constante.id}>
                      <td>{afficherDate(constante.dateMesure)}</td>

                      <td>
                        {beneficiaire ? (
                          <div className={styles.identite}>
                            <div className={styles.avatar}>
                              {beneficiaire.prenom.charAt(0).toUpperCase()}
                              {beneficiaire.nom.charAt(0).toUpperCase()}
                            </div>

                            <div>
                              <strong>
                                {beneficiaire.nom} {beneficiaire.prenom}
                              </strong>
                              <small className={styles.numero}>
                                {beneficiaire.numeroDossier}
                              </small>
                            </div>
                          </div>
                        ) : (
                          <span>Bénéficiaire indisponible</span>
                        )}
                      </td>

                      <td>
                        {constante.temperature !== null
                          ? `${constante.temperature} °C`
                          : "—"}
                      </td>

                      <td>{constante.tensionArterielle || "—"}</td>







                      <td>
                        {constante.poids !== null
                          ? `${constante.poids} kg`
                          : "—"}
                      </td>

                      <td>
                        {constante.taille !== null
                          ? `${constante.taille} cm`
                          : "—"}
                      </td>

                      <td>{constante.observations || "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className={styles.piedListe}>
          {constantes.length} mesure(s) affichée(s)
        </div>
      </section>

      {modalOuverte && (
        <div
          className={styles.overlay}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              fermerFormulaire();
            }
          }}
        >
          <section
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="titre-nouvelle-constante"
          >
            <header className={styles.modalEntete}>
              <div className={styles.modalIcone}>
                <Icone nom="constantes" taille={23} />
              </div>

              <div className={styles.modalTitre}>
                <h2 id="titre-nouvelle-constante">Nouvelle constante</h2>
                <p>Informations médicales du bénéficiaire</p>
              </div>

              <button
                className={styles.fermer}
                type="button"
                onClick={fermerFormulaire}
                disabled={enregistrement}
                aria-label="Fermer"
              >
                ×
              </button>
            </header>

            <form
              className={styles.formulaire}
              onSubmit={enregistrerConstante}
            >
              <div className={styles.modalCorps}>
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

                <label>
                  Date et heure *
                  <input
                    type="datetime-local"
                    required
                    max={dateLocale()}
                    value={formulaire.dateMesure}
                    onChange={(event) =>
                      modifierChamp("dateMesure", event.target.value)
                    }
                  />
                </label>

                <label>
                  Température (°C)
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    placeholder="Ex. : 37.2"
                    value={formulaire.temperature}
                    onChange={(event) =>
                      modifierChamp("temperature", event.target.value)
                    }
                  />
                </label>

                <label>
                  Tension artérielle (mmHg)
                  <input
                    type="text"
                    maxLength={20}
                    placeholder="Ex. : 120/80"
                    value={formulaire.tensionArterielle}
                    onChange={(event) =>
                      modifierChamp("tensionArterielle", event.target.value)
                    }
                  />
                </label>







                <label>
                  Poids (kg)
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    placeholder="Ex. : 25.5"
                    value={formulaire.poids}
                    onChange={(event) =>
                      modifierChamp("poids", event.target.value)
                    }
                  />
                </label>

                <label>
                  Taille (cm)
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    placeholder="Ex. : 120"
                    value={formulaire.taille}
                    onChange={(event) =>
                      modifierChamp("taille", event.target.value)
                    }
                  />
                </label>

                <label style={{ gridColumn: "1 / -1" }}>
                  Observations
                  <textarea
                    rows={2}
                    maxLength={1000}
                    placeholder="Observations complémentaires..."
                    value={formulaire.observations}
                    onChange={(event) =>
                      modifierChamp("observations", event.target.value)
                    }
                    style={{
                      boxSizing: "border-box",
                      width: "100%",
                      minWidth: 0,
                      padding: "8px",
                      border: "1px solid #e4cbb8",
                      borderRadius: "8px",
                      outline: "none",
                      resize: "vertical",
                      fontFamily: "inherit",
                      fontSize: "11px",
                    }}
                  />
                </label>

                {erreur && (
                  <div className={styles.erreur} role="alert">
                    {erreur}
                  </div>
                )}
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
                  disabled={enregistrement}
                >
                  {enregistrement
                    ? "Enregistrement..."
                    : "Enregistrer"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}