
"use client";

import { useEffect, useState, type FormEvent } from "react";
import styles from "./parametres.module.css";

type Onglet = "association" | "profil" | "securite" | "preferences";

type Administrateur = {
  id: number;
  nom: string;
  prenom: string;
  telephone: string | null;
  email: string;
};

type Association = {
  nom: string;
  logoUrl: string | null;
  adresse: string | null;
  telephone: string | null;
  email: string | null;
};

type Preferences = {
  langue: string;
  theme: string;
  formatDate: string;
};

const onglets: { id: Onglet; titre: string; description: string; icone: string }[] = [
  {
    id: "association",
    titre: "Association",
    description: "Identité et coordonnées d'AFAKA",
    icone: "🏢",
  },
  {
    id: "profil",
    titre: "Mon profil",
    description: "Informations personnelles",
    icone: "👤",
  },
  {
    id: "securite",
    titre: "Sécurité",
    description: "Gestion du mot de passe",
    icone: "🔒",
  },
  {
    id: "preferences",
    titre: "Préférences",
    description: "Personnalisation de l'application",
    icone: "⚙️",
  },
];

export default function ParametresPage() {
  const [ongletActif, setOngletActif] = useState<Onglet>("association");

  const [administrateur, setAdministrateur] = useState<Administrateur | null>(null);

  const [association, setAssociation] = useState<Association>({
    nom: "AFAKA",
    logoUrl: "",
    adresse: "",
    telephone: "",
    email: "",
  });

  const [preferences, setPreferences] = useState<Preferences>({
    langue: "fr",
    theme: "CLAIR",
    formatDate: "DD/MM/YYYY",
  });

  const [ancienMotDePasse, setAncienMotDePasse] = useState("");
  const [nouveauMotDePasse, setNouveauMotDePasse] = useState("");
  const [confirmationMotDePasse, setConfirmationMotDePasse] = useState("");

  const [chargement, setChargement] = useState(true);
  const [enregistrement, setEnregistrement] = useState(false);
  const [message, setMessage] = useState("");
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    let actif = true;

    async function chargerParametres() {
      try {
        const response = await fetch("/api/admin/parametres", {
          method: "GET",
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Impossible de charger les paramètres.");
        }

        if (!actif) return;

        setAdministrateur(data.administrateur);

        setAssociation({
          nom: data.association?.nom ?? "AFAKA",
          logoUrl: data.association?.logoUrl ?? "",
          adresse: data.association?.adresse ?? "",
          telephone: data.association?.telephone ?? "",
          email: data.association?.email ?? "",
        });

        setPreferences({
          langue: data.preferences?.langue ?? "fr",
          theme: data.preferences?.theme ?? "CLAIR",
          formatDate: data.preferences?.formatDate ?? "DD/MM/YYYY",
        });
      } catch (error) {
        if (actif) {
          setErreur(
            error instanceof Error
              ? error.message
              : "Une erreur est survenue pendant le chargement."
          );
        }
      } finally {
        if (actif) setChargement(false);
      }
    }

    chargerParametres();

    return () => {
      actif = false;
    };
  }, []);

  function changerOnglet(onglet: Onglet) {
    setOngletActif(onglet);
    setMessage("");
    setErreur("");
  }

  async function enregistrer(
    event: FormEvent<HTMLFormElement>,
    donnees: Record<string, string | null>
  ) {
    event.preventDefault();

    setMessage("");
    setErreur("");
    setEnregistrement(true);

    try {
      const response = await fetch("/api/admin/parametres", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(donnees),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "L'enregistrement a échoué.");
      }

      if (data.association) {
        setAssociation({
          nom: data.association.nom ?? "",
          logoUrl: data.association.logoUrl ?? "",
          adresse: data.association.adresse ?? "",
          telephone: data.association.telephone ?? "",
          email: data.association.email ?? "",
        });
      }

      if (data.administrateur) {
        setAdministrateur(data.administrateur);
      }

      if (data.preferences) {
        setPreferences({
          langue: data.preferences.langue,
          theme: data.preferences.theme,
          formatDate: data.preferences.formatDate,
        });
      }

      setMessage(data.message || "Modifications enregistrées avec succès.");
    } catch (error) {
      setErreur(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue pendant l'enregistrement."
      );
    } finally {
      setEnregistrement(false);
    }
  }

  function enregistrerMotDePasse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (nouveauMotDePasse !== confirmationMotDePasse) {
      setErreur("La confirmation du nouveau mot de passe ne correspond pas.");
      setMessage("");
      return;
    }

    if (nouveauMotDePasse.length < 8) {
      setErreur("Le nouveau mot de passe doit contenir au moins 8 caractères.");
      setMessage("");
      return;
    }

    void enregistrer(event, {
      section: "motDePasse",
      ancienMotDePasse,
      nouveauMotDePasse,
    }).then(() => {
      // Les champs sont vidés après un enregistrement réussi.
      // Le message de réussite est conservé.
    });
  }

  async function soumettreMotDePasse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (nouveauMotDePasse !== confirmationMotDePasse) {
      setErreur("La confirmation du nouveau mot de passe ne correspond pas.");
      setMessage("");
      return;
    }

    if (nouveauMotDePasse.length < 8) {
      setErreur("Le nouveau mot de passe doit contenir au moins 8 caractères.");
      setMessage("");
      return;
    }

    setMessage("");
    setErreur("");
    setEnregistrement(true);

    try {
      const response = await fetch("/api/admin/parametres", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: "motDePasse",
          ancienMotDePasse,
          nouveauMotDePasse,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "La modification du mot de passe a échoué.");
      }

      setAncienMotDePasse("");
      setNouveauMotDePasse("");
      setConfirmationMotDePasse("");
      setMessage(data.message || "Mot de passe modifié avec succès.");
    } catch (error) {
      setErreur(
        error instanceof Error
          ? error.message
          : "Une erreur est survenue."
      );
    } finally {
      setEnregistrement(false);
    }
  }

  if (chargement) {
    return (
      <div className={styles.page}>
        <div className={styles.chargement}>
          <span className={styles.indicateur} />
          Chargement des paramètres...
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <header className={styles.entete}>
        <div>
          <p className={styles.surTitre}>CONFIGURATION</p>
          <h1>Paramètres</h1>
          <p className={styles.description}>
            Gérez les informations de l'association et personnalisez votre espace.
          </p>
        </div>
        <div className={styles.enteteIcone}>⚙️</div>
      </header>

      {(message || erreur) && (
        <div className={erreur ? styles.messageErreur : styles.messageSucces}>
          <span>{erreur ? "⚠" : "✓"}</span>
          {erreur || message}
        </div>
      )}

      <div className={styles.contenu}>
        <aside className={styles.navigation}>
          <h2>PARAMÈTRES GÉNÉRAUX</h2>

          {onglets.map((onglet) => (
            <button
              key={onglet.id}
              type="button"
              className={`${styles.onglet} ${
                ongletActif === onglet.id ? styles.ongletActif : ""
              }`}
              onClick={() => changerOnglet(onglet.id)}
            >
              <span className={styles.ongletIcone}>{onglet.icone}</span>
              <span className={styles.ongletTexte}>
                <strong>{onglet.titre}</strong>
                <small>{onglet.description}</small>
              </span>
              <span className={styles.ongletFleche}>›</span>
            </button>
          ))}

          <div className={styles.infoNavigation}>
            <span>ℹ</span>
            <p>
              Les modifications sont enregistrées dans la base de données de
              l'application.
            </p>
          </div>
        </aside>

        <section className={styles.panneau}>
          {ongletActif === "association" && (
            <>
              <div className={styles.sectionEntete}>
                <div>
                  <p className={styles.surTitre}>IDENTITÉ</p>
                  <h2>Informations de l'association</h2>
                  <p>Renseignez les coordonnées officielles d'AFAKA.</p>
                </div>
                <span className={styles.sectionIcone}>🏢</span>
              </div>

              <form
                className={styles.formulaire}
                onSubmit={(event) =>
                  enregistrer(event, {
                    section: "association",
                    ...association,
                  })
                }
              >
                <div className={styles.champ}>
                  <label htmlFor="associationNom">Nom de l'association *</label>
                  <input
                    id="associationNom"
                    value={association.nom}
                    onChange={(event) =>
                      setAssociation({ ...association, nom: event.target.value })
                    }
                    maxLength={150}
                    required
                  />
                </div>

                <div className={styles.champ}>
                  <label htmlFor="associationLogo">Adresse du logo</label>
                  <input
                    id="associationLogo"
                    type="url"
                    placeholder="https://exemple.com/logo.png"
                    value={association.logoUrl ?? ""}
                    onChange={(event) =>
                      setAssociation({ ...association, logoUrl: event.target.value })
                    }
                    maxLength={500}
                  />
                  <small>Adresse web de l'image du logo.</small>
                </div>

                <div className={styles.champ}>
                  <label htmlFor="associationAdresse">Adresse</label>
                  <input
                    id="associationAdresse"
                    value={association.adresse ?? ""}
                    onChange={(event) =>
                      setAssociation({ ...association, adresse: event.target.value })
                    }
                    maxLength={255}
                    placeholder="Adresse de l'association"
                  />
                </div>

                <div className={styles.grilleChamps}>
                  <div className={styles.champ}>
                    <label htmlFor="associationTelephone">Téléphone</label>
                    <input
                      id="associationTelephone"
                      type="tel"
                      value={association.telephone ?? ""}
                      onChange={(event) =>
                        setAssociation({
                          ...association,
                          telephone: event.target.value,
                        })
                      }
                      maxLength={30}
                      placeholder="+261..."
                    />
                  </div>

                  <div className={styles.champ}>
                    <label htmlFor="associationEmail">E-mail</label>
                    <input
                      id="associationEmail"
                      type="email"
                      value={association.email ?? ""}
                      onChange={(event) =>
                        setAssociation({ ...association, email: event.target.value })
                      }
                      maxLength={191}
                      placeholder="contact@afaka.mg"
                    />
                  </div>
                </div>

                {association.logoUrl && (
                  <div className={styles.apercuLogo}>
                    <span>Aperçu du logo</span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={association.logoUrl}
                      alt="Logo de l'association"
                    />
                  </div>
                )}

                <div className={styles.actions}>
                  <button
                    type="submit"
                    className={styles.boutonPrincipal}
                    disabled={enregistrement}
                  >
                    {enregistrement ? "Enregistrement..." : "Enregistrer les informations"}
                  </button>
                </div>
              </form>
            </>
          )}

          {ongletActif === "profil" && (
            <>
              <div className={styles.sectionEntete}>
                <div>
                  <p className={styles.surTitre}>COMPTE PERSONNEL</p>
                  <h2>Profil administrateur</h2>
                  <p>Modifiez les informations de votre compte.</p>
                </div>
                <span className={styles.sectionIcone}>👤</span>
              </div>

              {administrateur && (
                <div className={styles.identite}>
                  <div className={styles.avatar}>
                    {administrateur.prenom?.charAt(0)}
                    {administrateur.nom?.charAt(0)}
                  </div>
                  <div>
                    <strong>
                      {administrateur.prenom} {administrateur.nom}
                    </strong>
                    <span>Administrateur AFAKA</span>
                  </div>
                </div>
              )}

              <form
                className={styles.formulaire}
                onSubmit={(event) =>
                  enregistrer(event, {
                    section: "profil",
                    nom: administrateur?.nom ?? "",
                    prenom: administrateur?.prenom ?? "",
                    telephone: administrateur?.telephone ?? "",
                    email: administrateur?.email ?? "",
                  })
                }
              >
                <div className={styles.grilleChamps}>
                  <div className={styles.champ}>
                    <label htmlFor="profilNom">Nom *</label>
                    <input
                      id="profilNom"
                      value={administrateur?.nom ?? ""}
                      onChange={(event) =>
                        setAdministrateur((ancien) =>
                          ancien ? { ...ancien, nom: event.target.value } : ancien
                        )
                      }
                      maxLength={100}
                      required
                    />
                  </div>

                  <div className={styles.champ}>
                    <label htmlFor="profilPrenom">Prénom *</label>
                    <input
                      id="profilPrenom"
                      value={administrateur?.prenom ?? ""}
                      onChange={(event) =>
                        setAdministrateur((ancien) =>
                          ancien ? { ...ancien, prenom: event.target.value } : ancien
                        )
                      }
                      maxLength={100}
                      required
                    />
                  </div>
                </div>

                <div className={styles.champ}>
                  <label htmlFor="profilEmail">Adresse e-mail *</label>
                  <input
                    id="profilEmail"
                    type="email"
                    value={administrateur?.email ?? ""}
                    onChange={(event) =>
                      setAdministrateur((ancien) =>
                        ancien ? { ...ancien, email: event.target.value } : ancien
                      )
                    }
                    maxLength={191}
                    required
                  />
                  <small>Votre session sera conservée si vous modifiez votre e-mail.</small>
                </div>

                <div className={styles.champ}>
                  <label htmlFor="profilTelephone">Téléphone</label>
                  <input
                    id="profilTelephone"
                    type="tel"
                    value={administrateur?.telephone ?? ""}
                    onChange={(event) =>
                      setAdministrateur((ancien) =>
                        ancien ? { ...ancien, telephone: event.target.value } : ancien
                      )
                    }
                    maxLength={30}
                    placeholder="+261..."
                  />
                </div>

                <div className={styles.actions}>
                  <button
                    type="submit"
                    className={styles.boutonPrincipal}
                    disabled={enregistrement}
                  >
                    {enregistrement ? "Enregistrement..." : "Enregistrer mon profil"}
                  </button>
                </div>
              </form>
            </>
          )}

          {ongletActif === "securite" && (
            <>
              <div className={styles.sectionEntete}>
                <div>
                  <p className={styles.surTitre}>PROTECTION DU COMPTE</p>
                  <h2>Sécurité et mot de passe</h2>
                  <p>Choisissez un mot de passe personnel et sécurisé.</p>
                </div>
                <span className={styles.sectionIcone}>🔒</span>
              </div>

              <div className={styles.conseil}>
                <strong>Conseil de sécurité</strong>
                <p>
                  Utilisez un mot de passe d'au moins 8 caractères. Évitez les
                  informations faciles à deviner.
                </p>
              </div>

              <form className={styles.formulaire} onSubmit={soumettreMotDePasse}>
                <div className={styles.champ}>
                  <label htmlFor="ancienMotDePasse">Mot de passe actuel *</label>
                  <input
                    id="ancienMotDePasse"
                    type="password"
                    autoComplete="current-password"
                    value={ancienMotDePasse}
                    onChange={(event) => setAncienMotDePasse(event.target.value)}
                    required
                  />
                </div>

                <div className={styles.champ}>
                  <label htmlFor="nouveauMotDePasse">Nouveau mot de passe *</label>
                  <input
                    id="nouveauMotDePasse"
                    type="password"
                    autoComplete="new-password"
                    value={nouveauMotDePasse}
                    onChange={(event) => setNouveauMotDePasse(event.target.value)}
                    minLength={8}
                    required
                  />
                </div>

                <div className={styles.champ}>
                  <label htmlFor="confirmationMotDePasse">
                    Confirmer le nouveau mot de passe *
                  </label>
                  <input
                    id="confirmationMotDePasse"
                    type="password"
                    autoComplete="new-password"
                    value={confirmationMotDePasse}
                    onChange={(event) =>
                      setConfirmationMotDePasse(event.target.value)
                    }
                    minLength={8}
                    required
                  />
                </div>

                <div className={styles.actions}>
                  <button
                    type="submit"
                    className={styles.boutonPrincipal}
                    disabled={enregistrement}
                  >
                    {enregistrement ? "Modification..." : "Modifier le mot de passe"}
                  </button>
                </div>
              </form>
            </>
          )}

          {ongletActif === "preferences" && (
            <>
              <div className={styles.sectionEntete}>
                <div>
                  <p className={styles.surTitre}>PERSONNALISATION</p>
                  <h2>Préférences de l'application</h2>
                  <p>Choisissez les préférences de votre espace.</p>
                </div>
                <span className={styles.sectionIcone}>⚙️</span>
              </div>

              <form
                className={styles.formulaire}
                onSubmit={(event) =>
                  enregistrer(event, {
                    section: "preferences",
                    ...preferences,
                  })
                }
              >
                <div className={styles.champ}>
                  <label htmlFor="langue">Langue de l'application</label>
                  <select
                    id="langue"
                    value={preferences.langue}
                    onChange={(event) =>
                      setPreferences({ ...preferences, langue: event.target.value })
                    }
                  >
                    <option value="fr">Français</option>
                    <option value="mg">Malagasy</option>
                  </select>
                  <small>Langues proposées dans les préférences.</small>
                </div>

                <div className={styles.champ}>
                  <label htmlFor="theme">Thème de l'application</label>
                  <select
                    id="theme"
                    value={preferences.theme}
                    onChange={(event) =>
                      setPreferences({ ...preferences, theme: event.target.value })
                    }
                  >
                    <option value="CLAIR">Clair</option>
                    <option value="SOMBRE">Sombre</option>
                  </select>
                  <small>Le choix est enregistré dans tes préférences.</small>
                </div>

                <div className={styles.champ}>
                  <label htmlFor="formatDate">Format des dates</label>
                  <select
                    id="formatDate"
                    value={preferences.formatDate}
                    onChange={(event) =>
                      setPreferences({
                        ...preferences,
                        formatDate: event.target.value,
                      })
                    }
                  >
                    <option value="DD/MM/YYYY">Jour / Mois / Année</option>
                    <option value="YYYY-MM-DD">Année - Mois - Jour</option>
                  </select>
                </div>

                <div className={styles.actions}>
                  <button
                    type="submit"
                    className={styles.boutonPrincipal}
                    disabled={enregistrement}
                  >
                    {enregistrement ? "Enregistrement..." : "Enregistrer les préférences"}
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}