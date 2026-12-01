
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import styles from "./beneficiaires.module.css";

type Beneficiaire = {
  id: string;
  numeroDossier: string;
  nom: string;
  prenom: string;
  classe: string | null;
  sexe: "MASCULIN" | "FEMININ" | "AUTRE";
  dateNaissance: string | null;
  telephoneParent: string | null;
  statut: "ACTIF" | "INACTIF";
  createdAt: string;
};

type FormulaireBeneficiaire = {
  nom: string;
  prenom: string;
  classe: string;
  sexe: "MASCULIN" | "FEMININ" | "AUTRE";
  dateNaissance: string;
  telephoneParent: string;
};

const formulaireVide: FormulaireBeneficiaire = {
  nom: "",
  prenom: "",
  classe: "",
  sexe: "MASCULIN",
  dateNaissance: "",
  telephoneParent: "",
};

function datePourChamp(date: string | null): string {
  if (!date) return "";
  return date.slice(0, 10);
}

function datePourAffichage(date: string | null): string {
  if (!date) return "—";

  const valeur = new Date(date);
  if (Number.isNaN(valeur.getTime())) return "—";

  return valeur.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function AdminBeneficiairesPage() {
  const [beneficiaires, setBeneficiaires] = useState<Beneficiaire[]>([]);
  const [recherche, setRecherche] = useState("");
  const [filtreStatut, setFiltreStatut] = useState("TOUS");
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");

  const [modalOuvert, setModalOuvert] = useState(false);
const [beneficiaireSelectionne, setBeneficiaireSelectionne] =
  useState<Beneficiaire | null>(null);

const [beneficiaireAArchiver, setBeneficiaireAArchiver] =
  useState<Beneficiaire | null>(null);

const [archivageEnCours, setArchivageEnCours] = useState(false);
const [beneficiaireAReactiver, setBeneficiaireAReactiver] =
  useState<Beneficiaire | null>(null);

const [reactivationEnCours, setReactivationEnCours] = useState(false);

const [formulaire, setFormulaire] =
  useState<FormulaireBeneficiaire>(formulaireVide);
  const [enregistrement, setEnregistrement] = useState(false);

  const chargerBeneficiaires = useCallback(async () => {
    setChargement(true);
    setErreur("");

    try {
      const parametres = new URLSearchParams();

      if (recherche.trim()) {
        parametres.set("recherche", recherche.trim());
      }

      const reponse = await fetch(
        `/api/admin/beneficiaires?${parametres.toString()}`,
        { cache: "no-store" }
      );

      const donnees = await reponse.json();

      if (!reponse.ok) {
        throw new Error(
          donnees.error || donnees.message || "Impossible de charger les bénéficiaires."
        );
      }

      const liste = Array.isArray(donnees)
        ? donnees
        : donnees.beneficiaires ?? donnees.data ?? [];

      setBeneficiaires(liste);
    } catch (error) {
      setErreur(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue lors du chargement."
      );
    } finally {
      setChargement(false);
    }
  }, [recherche]);
const reactiverBeneficiaire = (beneficiaire: Beneficiaire) => {
  setErreur("");
  setMessage("");
  setBeneficiaireAReactiver(beneficiaire);
};

const confirmerReactivation = async () => {
  if (!beneficiaireAReactiver || reactivationEnCours) return;

  setReactivationEnCours(true);
  setErreur("");

  try {
    const reponse = await fetch("/api/admin/beneficiaires", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        id: beneficiaireAReactiver.id,
        action: "REACTIVER",
      }),
    });

    const donnees = await reponse.json();

    if (!reponse.ok) {
      throw new Error(
        donnees.error ||
          donnees.message ||
          "La réactivation a échoué."
      );
    }

    setBeneficiaireAReactiver(null);

    setMessage(
      `${beneficiaireAReactiver.prenom} ${beneficiaireAReactiver.nom} a été réactivé avec succès.`
    );

    await chargerBeneficiaires();
  } catch (error) {
    setErreur(
      error instanceof Error
        ? error.message
        : "Impossible de réactiver ce bénéficiaire."
    );
  } finally {
    setReactivationEnCours(false);
  }
};

  useEffect(() => {
    const delai = window.setTimeout(() => {
      void chargerBeneficiaires();
    }, 250);

    return () => window.clearTimeout(delai);
  }, [chargerBeneficiaires]);

  const ouvrirAjout = () => {
    setBeneficiaireSelectionne(null);
    setFormulaire(formulaireVide);
    setErreur("");
    setMessage("");
    setModalOuvert(true);
  };

  const ouvrirModification = (beneficiaire: Beneficiaire) => {
    setBeneficiaireSelectionne(beneficiaire);
    setFormulaire({
      nom: beneficiaire.nom,
      prenom: beneficiaire.prenom,
      classe: beneficiaire.classe ?? "",
      sexe: beneficiaire.sexe,
      dateNaissance: datePourChamp(beneficiaire.dateNaissance),
      telephoneParent: beneficiaire.telephoneParent ?? "",
    });
    setErreur("");
    setMessage("");
    setModalOuvert(true);
  };

  const fermerModal = () => {
    if (enregistrement) return;
    setModalOuvert(false);
    setBeneficiaireSelectionne(null);
    setFormulaire(formulaireVide);
  };

  const modifierChamp = (
    champ: keyof FormulaireBeneficiaire,
    valeur: string
  ) => {
    setFormulaire((precedent) => ({
      ...precedent,
      [champ]: valeur,
    }));
  };

  const enregistrerBeneficiaire = async (evenement: FormEvent<HTMLFormElement>) => {
    evenement.preventDefault();
    setErreur("");
    setMessage("");

    if (!formulaire.nom.trim() || !formulaire.prenom.trim()) {
      setErreur("Veuillez renseigner le nom et le prénom.");
      return;
    }

    if (!formulaire.classe.trim()) {
      setErreur("Veuillez renseigner la classe.");
      return;
    }

    if (!formulaire.telephoneParent.trim()) {
      setErreur("Veuillez renseigner le téléphone du parent.");
      return;
    }

    setEnregistrement(true);

    try {
      const modification = Boolean(beneficiaireSelectionne);

      const corps = {
        ...(modification ? { id: beneficiaireSelectionne!.id } : {}),
        nom: formulaire.nom.trim(),
        prenom: formulaire.prenom.trim(),
        classe: formulaire.classe.trim(),
        sexe: formulaire.sexe,
        dateNaissance: formulaire.dateNaissance || null,
        telephoneParent: formulaire.telephoneParent.trim(),
      };

      const reponse = await fetch("/api/admin/beneficiaires", {
        method: modification ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(corps),
      });

      const donnees = await reponse.json();

      if (!reponse.ok) {
        throw new Error(
          donnees.error || donnees.message || "L'enregistrement a échoué."
        );
      }

      setModalOuvert(false);
      setBeneficiaireSelectionne(null);
      setFormulaire(formulaireVide);
      setMessage(
        modification
          ? "Les informations du bénéficiaire ont été modifiées."
          : "Le bénéficiaire a été ajouté avec succès."
      );

      await chargerBeneficiaires();
    } catch (error) {
      setErreur(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue pendant l'enregistrement."
      );
    } finally {
      setEnregistrement(false);
    }
  };

 const archiverBeneficiaire = (beneficiaire: Beneficiaire) => {
  setErreur("");
  setMessage("");
  setBeneficiaireAArchiver(beneficiaire);
};

const confirmerArchivage = async () => {
  if (!beneficiaireAArchiver || archivageEnCours) return;

  setArchivageEnCours(true);
  setErreur("");

  try {
    const reponse = await fetch("/api/admin/beneficiaires", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        id: beneficiaireAArchiver.id,
      }),
    });

    const donnees = await reponse.json();

    if (!reponse.ok) {
      throw new Error(
        donnees.error || donnees.message || "L'archivage a échoué."
      );
    }

    setBeneficiaireAArchiver(null);
    setMessage(
      `${beneficiaireAArchiver.prenom} ${beneficiaireAArchiver.nom} a été archivé avec succès.`
    );

    await chargerBeneficiaires();
  } catch (error) {
    setErreur(
      error instanceof Error
        ? error.message
        : "Impossible d'archiver ce bénéficiaire."
    );
  } finally {
    setArchivageEnCours(false);
  }
};
  const listeFiltree = beneficiaires.filter((beneficiaire) => {
    if (filtreStatut === "ACTIF") return beneficiaire.statut === "ACTIF";
    if (filtreStatut === "INACTIF") return beneficiaire.statut === "INACTIF";
    return true;
  });

  const nombreActifs = beneficiaires.filter(
    (beneficiaire) => beneficiaire.statut === "ACTIF"
  ).length;

  const nombreArchives = beneficiaires.filter(
    (beneficiaire) => beneficiaire.statut === "INACTIF"
  ).length;

  return (
    <main className={styles.page}>
      <header className={styles.entete}>
        <div>
          <p className={styles.surtitre}>ESPACE ADMINISTRATEUR</p>
          <h1 className={styles.titre}>Gestion des bénéficiaires</h1>
          <p className={styles.description}>
            Consultez, ajoutez et gérez les dossiers des bénéficiaires.
          </p>
        </div>

        <button
          type="button"
          className={styles.boutonAjouter}
          onClick={ouvrirAjout}
        >
          <span className={styles.plus}>+</span>
          Ajouter un bénéficiaire
        </button>
      </header>

      <section className={styles.statistiques}>
        <article className={styles.carteStatistique}>
          <span className={styles.statistiqueLibelle}>Total affiché</span>
          <strong>{beneficiaires.length}</strong>
        </article>

        <article className={styles.carteStatistique}>
          <span className={styles.statistiqueLibelle}>Bénéficiaires actifs</span>
          <strong>{nombreActifs}</strong>
        </article>

        <article className={styles.carteStatistique}>
          <span className={styles.statistiqueLibelle}>Dossiers archivés</span>
          <strong>{nombreArchives}</strong>
        </article>
      </section>

      <section className={styles.sectionListe}>
        <div className={styles.enteteListe}>
          <div>
            <h2>Liste des bénéficiaires</h2>
            <p>Recherchez et consultez les dossiers enregistrés.</p>
          </div>

          <span className={styles.compteur}>
            {listeFiltree.length} résultat(s)
          </span>
        </div>

        <div className={styles.outils}>
          <div className={styles.recherche}>
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              value={recherche}
              onChange={(evenement) => setRecherche(evenement.target.value)}
              placeholder="Rechercher par dossier, nom, classe..."
              aria-label="Rechercher un bénéficiaire"
            />
          </div>

          <select
            className={styles.filtre}
            value={filtreStatut}
            onChange={(evenement) => setFiltreStatut(evenement.target.value)}
            aria-label="Filtrer par statut"
          >
            <option value="TOUS">Tous les dossiers</option>
            <option value="ACTIF">Actifs</option>
            <option value="INACTIF">Archivés</option>
          </select>
        </div>

        {erreur && !modalOuvert && (
          <div className={styles.messageErreur}>{erreur}</div>
        )}

        {message && (
          <div className={styles.messageSucces}>{message}</div>
        )}

        {chargement ? (
          <div className={styles.etatVide}>Chargement des bénéficiaires...</div>
        ) : listeFiltree.length === 0 ? (
          <div className={styles.etatVide}>
            Aucun bénéficiaire trouvé.
          </div>
        ) : (
          <div className={styles.tableauConteneur}>
            <table className={styles.tableau}>
              <thead>
                <tr>
                  <th>N° DOSSIER</th>
                  <th>BÉNÉFICIAIRE</th>
                  <th>CLASSE</th>
                  <th>SEXE</th>
                  <th>DATE DE NAISSANCE</th>
                  <th>TÉLÉPHONE PARENT</th>
                  <th>STATUT</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {listeFiltree.map((beneficiaire) => (
                  <tr key={beneficiaire.id}>
                    <td className={styles.numeroDossier}>
                      {beneficiaire.numeroDossier}
                    </td>
                    <td>
                      <div className={styles.identite}>
                        <span className={styles.avatar}>
                          {beneficiaire.prenom.charAt(0).toUpperCase()}
                          {beneficiaire.nom.charAt(0).toUpperCase()}
                        </span>
                        <span>
                          <strong>
                            {beneficiaire.prenom} {beneficiaire.nom}
                          </strong>
                        </span>
                      </div>
                    </td>
                    <td>{beneficiaire.classe || "—"}</td>
                    <td>
                      {beneficiaire.sexe === "MASCULIN"
                        ? "Masculin"
                        : beneficiaire.sexe === "FEMININ"
                          ? "Féminin"
                          : "Autre"}
                    </td>
                    <td>{datePourAffichage(beneficiaire.dateNaissance)}</td>
                    <td>{beneficiaire.telephoneParent || "—"}</td>
                    <td>
                      <span
                        className={
                          beneficiaire.statut === "ACTIF"
                            ? styles.statutActif
                            : styles.statutArchive
                        }
                      >
                        {beneficiaire.statut === "ACTIF" ? "Actif" : "Archivé"}
                      </span>
                    </td>
                    <td>
                      <div className={styles.actions}>
                        <button
                          type="button"
                          className={styles.boutonModifier}
                          onClick={() => ouvrirModification(beneficiaire)}
                          title="Modifier"
                          aria-label={`Modifier ${beneficiaire.prenom} ${beneficiaire.nom}`}
                        >
                          ✎
                        </button>

{beneficiaire.statut === "ACTIF" ? (
  <button
    type="button"
    className={styles.boutonArchiver}
    onClick={() => archiverBeneficiaire(beneficiaire)}
    title="Archiver"
    aria-label={`Archiver ${beneficiaire.prenom} ${beneficiaire.nom}`}
  >
    ▣
  </button>
) : (
  <button
    type="button"
    className={styles.boutonModifier}
    onClick={() => reactiverBeneficiaire(beneficiaire)}
    title="Réactiver"
    aria-label={`Réactiver ${beneficiaire.prenom} ${beneficiaire.nom}`}
  >
    ↻
  </button>
)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalOuvert && (
        <div className={styles.overlay} onMouseDown={fermerModal}>
          <section
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="titre-modal-beneficiaire"
            onMouseDown={(evenement) => evenement.stopPropagation()}
          >
            <div className={styles.enteteModal}>
              <div>
                <p className={styles.surtitre}>GESTION DU DOSSIER</p>
                <h2 id="titre-modal-beneficiaire">
                  {beneficiaireSelectionne
                    ? "Modifier le bénéficiaire"
                    : "Ajouter un bénéficiaire"}
                </h2>
                <p>
                  {beneficiaireSelectionne
                    ? "Modifiez les informations du bénéficiaire."
                    : "Remplissez les informations pour créer un dossier."}
                </p>
              </div>

              <button
                type="button"
                className={styles.boutonFermer}
                onClick={fermerModal}
                disabled={enregistrement}
                aria-label="Fermer"
              >
                ×
              </button>
            </div>

            {erreur && <div className={styles.messageErreur}>{erreur}</div>}

            <form onSubmit={enregistrerBeneficiaire}>
              {!beneficiaireSelectionne && (
                <p className={styles.infoDossier}>
                  Le numéro de dossier sera attribué automatiquement.
                </p>
              )}

              <div className={styles.grilleFormulaire}>
                <label className={styles.champ}>
                  <span>Nom *</span>
                  <input
                    value={formulaire.nom}
                    onChange={(e) => modifierChamp("nom", e.target.value)}
                    required
                    maxLength={100}
                  />
                </label>

                <label className={styles.champ}>
                  <span>Prénom *</span>
                  <input
                    value={formulaire.prenom}
                    onChange={(e) => modifierChamp("prenom", e.target.value)}
                    required
                    maxLength={100}
                  />
                </label>

                <label className={styles.champ}>
                  <span>Classe *</span>
                  <input
                    value={formulaire.classe}
                    onChange={(e) => modifierChamp("classe", e.target.value)}
                    required
                    maxLength={100}
                  />
                </label>

                <label className={styles.champ}>
                  <span>Sexe *</span>
                  <select
                    value={formulaire.sexe}
                    onChange={(e) =>
                      modifierChamp("sexe", e.target.value)
                    }
                    required
                  >
                    <option value="MASCULIN">Masculin</option>
                    <option value="FEMININ">Féminin</option>
                    <option value="AUTRE">Autre</option>
                  </select>
                </label>

                <label className={styles.champ}>
                  <span>Date de naissance</span>
                  <input
                    type="date"
                    value={formulaire.dateNaissance}
                    onChange={(e) =>
                      modifierChamp("dateNaissance", e.target.value)
                    }
                  />
                </label>

                <label className={styles.champ}>
                  <span>Téléphone du parent *</span>
                  <input
                    type="tel"
                    value={formulaire.telephoneParent}
                    onChange={(e) =>
                      modifierChamp("telephoneParent", e.target.value)
                    }
                    required
                    maxLength={30}
                  />
                </label>
              </div>

              <div className={styles.actionsModal}>
                <button
                  type="button"
                  className={styles.boutonAnnuler}
                  onClick={fermerModal}
                  disabled={enregistrement}
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  className={styles.boutonEnregistrer}
                  disabled={enregistrement}
                >
                  {enregistrement
                    ? "Enregistrement..."
                    : beneficiaireSelectionne
                      ? "Enregistrer les modifications"
                      : "Ajouter le bénéficiaire"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
{beneficiaireAArchiver && (
  <div
    className={styles.overlay}
    onMouseDown={() => {
      if (!archivageEnCours) {
        setBeneficiaireAArchiver(null);
      }
    }}
  >
    <section
      className={styles.modal}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="titre-confirmation-archive"
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className={styles.enteteModal}>
        <div>
          <p className={styles.surtitre}>CONFIRMATION</p>

          <h2 id="titre-confirmation-archive">
            Archiver ce bénéficiaire ?
          </h2>

          <p>
            Voulez-vous vraiment archiver{" "}
            <strong>
              {beneficiaireAArchiver.prenom}{" "}
              {beneficiaireAArchiver.nom}
            </strong>
            ?
          </p>
        </div>
      </div>

      <p className={styles.infoDossier}>
        Son historique médical sera conservé. Tu pourras toujours
        retrouver son dossier dans la liste des archives.
      </p>

      {erreur && (
        <div className={styles.messageErreur}>
          {erreur}
        </div>
      )}

      <div className={styles.actionsModal}>
        <button
          type="button"
          className={styles.boutonAnnuler}
          disabled={archivageEnCours}
          onClick={() => setBeneficiaireAArchiver(null)}
        >
          Annuler
        </button>

        <button
          type="button"
          className={styles.boutonEnregistrer}
          disabled={archivageEnCours}
          onClick={() => void confirmerArchivage()}
        >
          {archivageEnCours
            ? "Archivage..."
            : "Confirmer l'archivage"}
        </button>
      </div>
    </section>
  </div>
)}
{beneficiaireAReactiver && (
  <div
    className={styles.overlay}
    onMouseDown={() => {
      if (!reactivationEnCours) {
        setBeneficiaireAReactiver(null);
      }
    }}
  >
    <section
      className={styles.modal}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="titre-confirmation-reactivation"
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className={styles.enteteModal}>
        <div>
          <p className={styles.surtitre}>CONFIRMATION</p>

          <h2 id="titre-confirmation-reactivation">
            Réactiver ce bénéficiaire ?
          </h2>

          <p>
            Voulez-vous vraiment réactiver{" "}
            <strong>
              {beneficiaireAReactiver.prenom}{" "}
              {beneficiaireAReactiver.nom}
            </strong>
            ?
          </p>
        </div>
      </div>

      <p className={styles.infoDossier}>
        Son dossier redeviendra actif. Son numéro de dossier
        et son historique médical seront conservés.
      </p>

      {erreur && (
        <div className={styles.messageErreur}>
          {erreur}
        </div>
      )}

      <div className={styles.actionsModal}>
        <button
          type="button"
          className={styles.boutonAnnuler}
          disabled={reactivationEnCours}
          onClick={() => setBeneficiaireAReactiver(null)}
        >
          Annuler
        </button>

        <button
          type="button"
          className={styles.boutonEnregistrer}
          disabled={reactivationEnCours}
          onClick={() => void confirmerReactivation()}
        >
          {reactivationEnCours
            ? "Réactivation..."
            : "Confirmer la réactivation"}
        </button>
      </div>
    </section>
  </div>
)}
    </main>
  );
}