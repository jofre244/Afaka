
"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

type Role = "ADMIN" | "INFIRMIER" | "STAGIAIRE";

type Utilisateur = {
  id: number | string;
  nom: string;
  prenom: string;
  telephone: string | null;
  email: string;
  role: Role;
  actif: boolean;
  createdAt?: string;
};

const ROUGE = "#AD2039";
const DORE = "#E6C66B";
const CREME = "#FFF8E7";

const champ: React.CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  padding: "10px 12px",
  border: `1px solid ${DORE}`,
  borderRadius: 8,
  background: "#FFFFFF",
  color: "#4A2630",
  marginTop: 6,
};

function Icone({
  type,
}: {
  type: "modifier" | "actif" | "inactif" | "supprimer";
}) {
  const props = {
    width: 19,
    height: 19,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  if (type === "modifier") {
    return (
      <svg {...props}>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z" />
      </svg>
    );
  }

  // AJOUT : icône de suppression
  if (type === "supprimer") {
    return (
      <svg {...props}>
        <path d="M3 6h18" />
        <path d="M8 6V4h8v2" />
        <path d="m19 6-1 14H6L5 6" />
        <path d="M10 11v5" />
        <path d="M14 11v5" />
      </svg>
    );
  }

  if (type === "actif") {
    return (
      <svg {...props}>
        <rect x="3" y="11" width="18" height="11" rx="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    );
  }

  return (
    <svg {...props}>
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 9-3" />
    </svg>
  );
}

export default function UtilisateursPage() {
  const [utilisateurs, setUtilisateurs] = useState<Utilisateur[]>([]);
  const [chargement, setChargement] = useState(true);
  const [recherche, setRecherche] = useState("");
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");
  const [actionEnCours, setActionEnCours] = useState<number | null>(null);

  const [modalOuvert, setModalOuvert] = useState(false);
  const [utilisateurModifie, setUtilisateurModifie] =
    useState<Utilisateur | null>(null);

  const [nom, setNom] = useState("");
  const [prenom, setPrenom] = useState("");
  const [email, setEmail] = useState("");
  const [telephone, setTelephone] = useState("");
  const [role, setRole] = useState<Role>("STAGIAIRE");
  const [motDePasseTemporaire, setMotDePasseTemporaire] = useState("");

  const chargerUtilisateurs = useCallback(async () => {
    setChargement(true);
    setErreur("");

    try {
      const reponse = await fetch("/api/admin/utilisateurs", {
        method: "GET",
        cache: "no-store",
      });

      const donnees = await reponse.json();

      if (!reponse.ok) {
        throw new Error(
          donnees.message || "Impossible de charger les utilisateurs.",
        );
      }

      setUtilisateurs(
        Array.isArray(donnees.utilisateurs)
          ? donnees.utilisateurs
          : [],
      );
    } catch (e) {
      setErreur(
        e instanceof Error
          ? e.message
          : "Erreur lors du chargement des utilisateurs.",
      );
    } finally {
      setChargement(false);
    }
  }, []);

  useEffect(() => {
    void chargerUtilisateurs();
  }, [chargerUtilisateurs]);

  function viderFormulaire() {
    setNom("");
    setPrenom("");
    setEmail("");
    setTelephone("");
    setRole("STAGIAIRE");
    setUtilisateurModifie(null);
    setMotDePasseTemporaire("");
  }

  function ouvrirCreation() {
    viderFormulaire();
    setErreur("");
    setMessage("");
    setModalOuvert(true);
  }

  function ouvrirModification(u: Utilisateur) {
    setUtilisateurModifie(u);
    setNom(u.nom);
    setPrenom(u.prenom);
    setEmail(u.email);
    setTelephone(u.telephone ?? "");
    setRole(u.role);
    setMotDePasseTemporaire("");
    setErreur("");
    setMessage("");
    setModalOuvert(true);
  }

  function fermerModal() {
    setModalOuvert(false);
    viderFormulaire();
  }

  // CRÉATION ET MODIFICATION D'UN UTILISATEUR
  async function enregistrerUtilisateur(
    evenement: FormEvent<HTMLFormElement>,
  ) {
    evenement.preventDefault();
    setErreur("");
    setMessage("");
    setMotDePasseTemporaire("");

    const id = utilisateurModifie
      ? Number(utilisateurModifie.id)
      : null;

    if (id !== null && (!Number.isSafeInteger(id) || id <= 0)) {
      setErreur("Identifiant utilisateur invalide.");
      return;
    }

    setActionEnCours(id);

    try {
      const modification = utilisateurModifie !== null;

      const corps: Record<string, unknown> = {
        nom: nom.trim(),
        prenom: prenom.trim(),
        email: email.trim(),
        telephone: telephone.trim(),
        role,
      };

      // Ton API PATCH attend également l'identifiant dans le corps.
      if (modification) {
        corps.id = id;
      }

      const reponse = await fetch("/api/admin/utilisateurs", {
        method: modification ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(corps),
      });

      const donnees = await reponse.json();

      if (!reponse.ok) {
        throw new Error(
          donnees.message || "Impossible d'enregistrer l'utilisateur.",
        );
      }

      if (!modification && donnees.motDePasseTemporaire) {
        setMotDePasseTemporaire(donnees.motDePasseTemporaire);
        setMessage("Utilisateur créé avec succès.");
      } else {
        setMessage(
          modification
            ? "Utilisateur modifié avec succès."
            : "Utilisateur créé avec succès.",
        );
        setModalOuvert(false);
        viderFormulaire();
      }

      await chargerUtilisateurs();
    } catch (e) {
      setErreur(
        e instanceof Error ? e.message : "Une erreur est survenue.",
      );
    } finally {
      setActionEnCours(null);
    }
  }

  // ACTIVATION ET DÉSACTIVATION D'UN UTILISATEUR
  async function basculerStatut(u: Utilisateur) {
    const id = Number(u.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      setErreur("Identifiant utilisateur invalide.");
      return;
    }

    const action = u.actif ? "désactiver" : "réactiver";

    const confirme = window.confirm(
      `Voulez-vous vraiment ${action} le compte de ${u.prenom} ${u.nom} ?`,
    );

    if (!confirme) return;

    setErreur("");
    setMessage("");
    setActionEnCours(id);

    try {
      const reponse = await fetch("/api/admin/utilisateurs", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id,
          action: "toggle",
        }),
      });

      const donnees = await reponse.json();

      if (!reponse.ok) {
        throw new Error(
          donnees.message || "Impossible de modifier le statut du compte.",
        );
      }

      setMessage(
        donnees.message ||
          (u.actif
            ? "Compte désactivé avec succès."
            : "Compte réactivé avec succès."),
      );

      await chargerUtilisateurs();
    } catch (e) {
      setErreur(
        e instanceof Error ? e.message : "Une erreur est survenue.",
      );
    } finally {
      setActionEnCours(null);
    }
  }

  // AJOUT : suppression d'un utilisateur via l'API DELETE existante
  async function supprimerUtilisateur(u: Utilisateur) {
    const id = Number(u.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      setErreur("Identifiant utilisateur invalide.");
      return;
    }

    const confirme = window.confirm(
      `Voulez-vous vraiment supprimer le compte de ${u.prenom} ${u.nom} ? Cette action est définitive.`,
    );

    if (!confirme) return;

    setErreur("");
    setMessage("");
    setActionEnCours(id);

    try {
      const reponse = await fetch("/api/admin/utilisateurs", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id }),
      });

      const donnees = await reponse.json();

      if (!reponse.ok) {
        throw new Error(
          donnees.message || "Impossible de supprimer l'utilisateur.",
        );
      }

      setMessage(
        donnees.message || "Utilisateur supprimé avec succès.",
      );

      await chargerUtilisateurs();
    } catch (e) {
      setErreur(
        e instanceof Error
          ? e.message
          : "Erreur lors de la suppression de l'utilisateur.",
      );
    } finally {
      setActionEnCours(null);
    }
  }

  const filtres = utilisateurs.filter((u) => {
    const terme = recherche.trim().toLowerCase();

    return (
      `${u.nom} ${u.prenom}`.toLowerCase().includes(terme) ||
      u.email.toLowerCase().includes(terme) ||
      (u.telephone ?? "").toLowerCase().includes(terme) ||
      u.role.toLowerCase().includes(terme)
    );
  });

  return (
    <main
      style={{
        minHeight: "auto",
        padding: 16,
        color: "#4A2630",
        background: "rgba(255,248,231,0.91)",
        border: `1px solid ${DORE}`,
        borderRadius: 14,
        boxSizing: "border-box",
      }}
    >
      <header
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
          marginBottom: 18,
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              color: ROUGE,
              fontSize: 24,
              fontWeight: 800,
            }}
          >
            Gestion des utilisateurs
          </h1>
          <p
            style={{
              margin: "5px 0 0",
              color: "#8B6A19",
              fontSize: 12,
            }}
          >
            Créez et gérez les comptes du centre.
          </p>
        </div>

        <button
          type="button"
          onClick={ouvrirCreation}
          style={{
            border: "none",
            borderRadius: 9,
            padding: "10px 15px",
            background: ROUGE,
            color: "#FFFFFF",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          + Nouvel utilisateur
        </button>
      </header>

      {message && (
        <div
          role="status"
          style={{
            padding: 11,
            marginBottom: 12,
            borderRadius: 8,
            background: "#EAF8EC",
            color: "#216E39",
            border: "1px solid #A8D9B1",
            fontSize: 13,
          }}
        >
          {message}
        </div>
      )}

      {erreur && (
        <div
          role="alert"
          style={{
            padding: 11,
            marginBottom: 12,
            borderRadius: 8,
            background: "#FFF1F2",
            color: ROUGE,
            border: "1px solid #E9B7BE",
            fontSize: 13,
          }}
        >
          {erreur}
        </div>
      )}

      <input
        type="search"
        value={recherche}
        onChange={(e) => setRecherche(e.target.value)}
        placeholder="Rechercher un utilisateur..."
        style={{
          ...champ,
          marginTop: 0,
          marginBottom: 14,
        }}
      />

      {chargement ? (
        <p>Chargement des utilisateurs...</p>
      ) : (
        <div style={{ width: "100%", overflowX: "auto" }}>
          <table
            style={{
              width: "100%",
              minWidth: 650,
              borderCollapse: "collapse",
              background: "#FFFFFF",
              borderRadius: 10,
            }}
          >
            <thead>
              <tr style={{ background: "#FFF0D0" }}>
                {[
                  "Nom et prénom",
                  "E-mail",
                  "Téléphone",
                  "Rôle",
                  "Statut",
                  "Actions",
                ].map((titre) => (
                  <th
                    key={titre}
                    style={{
                      padding: "11px 10px",
                      textAlign: "left",
                      color: ROUGE,
                      fontSize: 12,
                      borderBottom: `1px solid ${DORE}`,
                    }}
                  >
                    {titre}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filtres.map((u) => {
                const id = Number(u.id);
                const enCours = actionEnCours === id;

                return (
                  <tr key={u.id}>
                    <td style={celluleStyle}>
                      <strong>
                        {u.nom} {u.prenom}
                      </strong>
                    </td>

                    <td style={celluleStyle}>{u.email}</td>

                    <td style={celluleStyle}>{u.telephone || "—"}</td>

                    <td style={celluleStyle}>
                      <span
                        style={{
                          padding: "4px 8px",
                          borderRadius: 20,
                          background: "#FFF0D0",
                          color: "#805B00",
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        {u.role}
                      </span>
                    </td>

                    <td style={celluleStyle}>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 5,
                          padding: "5px 8px",
                          borderRadius: 20,
                          background: u.actif ? "#EAF8EC" : "#FFF1F2",
                          color: u.actif ? "#216E39" : ROUGE,
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        <span
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: "50%",
                            background: u.actif ? "#27964B" : ROUGE,
                          }}
                        />
                        {u.actif ? "Actif" : "Inactif"}
                      </span>
                    </td>

                    <td style={celluleStyle}>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button
                          type="button"
                          title="Modifier l'utilisateur"
                          aria-label={`Modifier ${u.prenom} ${u.nom}`}
                          disabled={actionEnCours !== null}
                          onClick={() => ouvrirModification(u)}
                          style={{
                            width: 34,
                            height: 34,
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            border: `1px solid ${DORE}`,
                            borderRadius: 8,
                            background: "#FFFFFF",
                            color: "#946500",
                            cursor: "pointer",
                          }}
                        >
                          <Icone type="modifier" />
                        </button>

                        <button
                          type="button"
                          title={u.actif ? "Désactiver le compte" : "Réactiver le compte"}
                          aria-label={
                            u.actif
                              ? `Désactiver ${u.prenom} ${u.nom}`
                              : `Réactiver ${u.prenom} ${u.nom}`
                          }
                          disabled={actionEnCours !== null}
                          onClick={() => void basculerStatut(u)}
                          style={{
                            width: 34,
                            height: 34,
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            border: `1px solid ${u.actif ? "#E9B7BE" : "#A8D9B1"}`,
                            borderRadius: 8,
                            background: u.actif ? "#FFF1F2" : "#EAF8EC",
                            color: u.actif ? ROUGE : "#216E39",
                            cursor: enCours ? "wait" : "pointer",
                            opacity: enCours ? 0.6 : 1,
                          }}
                        >
                          <Icone type={u.actif ? "actif" : "inactif"} />
                        </button>

                        {/* AJOUT : bouton de suppression uniquement */}
                        <button
                          type="button"
                          title="Supprimer l'utilisateur"
                          aria-label={`Supprimer ${u.prenom} ${u.nom}`}
                          disabled={actionEnCours !== null}
                          onClick={() => void supprimerUtilisateur(u)}
                          style={{
                            width: 34,
                            height: 34,
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            border: "1px solid #E9B7BE",
                            borderRadius: 8,
                            background: "#FFF1F2",
                            color: ROUGE,
                            cursor: enCours ? "wait" : "pointer",
                            opacity: enCours ? 0.6 : 1,
                          }}
                        >
                          <Icone type="supprimer" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filtres.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    style={{
                      padding: 24,
                      textAlign: "center",
                      color: "#987A7F",
                    }}
                  >
                    Aucun utilisateur trouvé.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {modalOuvert && (
        <div
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) fermerModal();
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 2000,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            padding: 16,
            background: "rgba(39,17,24,0.48)",
            backdropFilter: "blur(6px)",
            boxSizing: "border-box",
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="titre-formulaire"
            style={{
              width: "100%",
              maxWidth: 520,
              maxHeight: "85dvh",
              overflowY: "auto",
              padding: 20,
              boxSizing: "border-box",
              border: `2px solid ${DORE}`,
              borderRadius: 14,
              background: CREME,
              boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 10,
                marginBottom: 18,
              }}
            >
              <h2
                id="titre-formulaire"
                style={{ margin: 0, color: ROUGE, fontSize: 20 }}
              >
                {utilisateurModifie
                  ? "Modifier l'utilisateur"
                  : "Créer un utilisateur"}
              </h2>

              <button
                type="button"
                onClick={fermerModal}
                aria-label="Fermer"
                style={{
                  border: "none",
                  background: "transparent",
                  color: ROUGE,
                  fontSize: 25,
                  cursor: "pointer",
                }}
              >
                ×
              </button>
            </div>

            <form onSubmit={enregistrerUtilisateur}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                  gap: 12,
                }}
              >
                <label style={labelStyle}>
                  Nom
                  <input
                    required
                    value={nom}
                    onChange={(e) => setNom(e.target.value)}
                    style={champ}
                  />
                </label>

                <label style={labelStyle}>
                  Prénom
                  <input
                    required
                    value={prenom}
                    onChange={(e) => setPrenom(e.target.value)}
                    style={champ}
                  />
                </label>

                <label style={labelStyle}>
                  Adresse e-mail
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    style={champ}
                  />
                </label>

                <label style={labelStyle}>
                  Téléphone
                  <input
                    value={telephone}
                    onChange={(e) => setTelephone(e.target.value)}
                    style={champ}
                  />
                </label>

                <label style={labelStyle}>
                  Fonction
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as Role)}
                    style={champ}
                    required
                  >
                    <option value="INFIRMIER">Infirmier(e)</option>
                    <option value="STAGIAIRE">Stagiaire</option>
                  </select>
                </label>
              </div>

              {erreur && (
                <p role="alert" style={{ color: ROUGE, fontSize: 13 }}>
                  {erreur}
                </p>
              )}

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 10,
                  marginTop: 20,
                }}
              >
                <button
                  type="button"
                  onClick={fermerModal}
                  style={{
                    padding: "10px 14px",
                    border: `1px solid ${DORE}`,
                    borderRadius: 8,
                    background: "#FFFFFF",
                    color: "#4A2630",
                    cursor: "pointer",
                  }}
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  disabled={actionEnCours !== null}
                  style={{
                    padding: "10px 14px",
                    border: "none",
                    borderRadius: 8,
                    background: ROUGE,
                    color: "#FFFFFF",
                    fontWeight: 700,
                    cursor: "pointer",
                    opacity: actionEnCours !== null ? 0.6 : 1,
                  }}
                >
                  {actionEnCours !== null
                    ? "Enregistrement..."
                    : utilisateurModifie
                      ? "Enregistrer"
                      : "Créer le compte"}
                </button>
              </div>
            </form>

            {motDePasseTemporaire && (
              <div
                style={{
                  marginTop: 18,
                  padding: 14,
                  border: "1px solid #A8D9B1",
                  borderRadius: 9,
                  background: "#EAF8EC",
                }}
              >
                <strong style={{ color: "#216E39" }}>
                  Mot de passe temporaire
                </strong>
                <p style={{ fontSize: 13 }}>
                  Communique ce mot de passe à l'utilisateur :
                </p>
                <code style={{ overflowWrap: "anywhere" }}>
                  {motDePasseTemporaire}
                </code>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard
                      .writeText(motDePasseTemporaire)
                      .then(() => setMessage("Mot de passe copié."))
                      .catch(() =>
                        setErreur("Impossible de copier le mot de passe."),
                      );
                  }}
                  style={{
                    display: "block",
                    marginTop: 10,
                    padding: "8px 12px",
                    border: "none",
                    borderRadius: 7,
                    background: "#216E39",
                    color: "#FFFFFF",
                    cursor: "pointer",
                  }}
                >
                  Copier le mot de passe
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}

const celluleStyle: React.CSSProperties = {
  padding: "11px 10px",
  textAlign: "left",
  fontSize: 12,
  borderBottom: "1px solid #F0E5D7",
  color: "#4A2630",
};

const labelStyle: React.CSSProperties = {
  display: "block",
  color: "#4A2630",
  fontSize: 12,
  fontWeight: 600,
};