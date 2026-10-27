
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function UtilisateursPage() {
  const router = useRouter();

  const [nom, setNom] = useState("");
  const [prenom, setPrenom] = useState("");
  const [telephone, setTelephone] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("STAGIAIRE");

  const [message, setMessage] = useState("");
  const [motDePasseTemporaire, setMotDePasseTemporaire] = useState("");
  const [chargement, setChargement] = useState(false);
  const [copieReussie, setCopieReussie] = useState(false);
  const [deconnexion, setDeconnexion] = useState(false);

  async function creerUtilisateur(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();
    setMessage("");
    setMotDePasseTemporaire("");
    setCopieReussie(false);
    setChargement(true);

    try {
      const reponse = await fetch("/api/admin/utilisateurs", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nom,
          prenom,
          telephone,
          email,
          role,
        }),
      });

      const resultat = await reponse.json();

      if (!reponse.ok) {
        setMessage(
          resultat.message || "Impossible de créer l'utilisateur."
        );
        return;
      }

      setMessage("Utilisateur créé avec succès.");

      if (typeof resultat.motDePasseTemporaire === "string") {
        setMotDePasseTemporaire(resultat.motDePasseTemporaire);
      } else {
        setMessage(
          "Le compte a été créé, mais le mot de passe temporaire n'a pas été reçu. Contactez l'administrateur technique."
        );
      }

      setNom("");
      setPrenom("");
      setTelephone("");
      setEmail("");
      setRole("STAGIAIRE");
    } catch {
      setMessage("Erreur de connexion au serveur.");
    } finally {
      setChargement(false);
    }
  }

  async function copierMotDePasse() {
    try {
      await navigator.clipboard.writeText(motDePasseTemporaire);
      setCopieReussie(true);
    } catch {
      setCopieReussie(false);
      setMessage(
        "La copie automatique a échoué. Sélectionnez le mot de passe pour le copier manuellement."
      );
    }
  }

  async function terminerEtSeDeconnecter() {
    setDeconnexion(true);
    setMessage("");

    try {
      const reponse = await fetch("/api/auth/logout", {
        method: "POST",
        cache: "no-store",
      });

      if (!reponse.ok) {
        setMessage("La déconnexion a échoué. Réessayez.");
        setDeconnexion(false);
        return;
      }

      window.location.replace("/connexion");
    } catch {
      setMessage("Impossible de contacter le serveur.");
      setDeconnexion(false);
    }
  }

  const champ = {
    width: "100%",
    minWidth: 0,
    boxSizing: "border-box" as const,
    padding: "10px",
    border: "1px solid #CBD5E1",
    borderRadius: "6px",
    fontSize: "14px",
    outlineColor: "#FFC107",
    background: "#FFFFFF",
  };

  const etiquette = {
    display: "block",
    marginBottom: "5px",
    fontSize: "13px",
    fontWeight: 600,
    color: "#334155",
  };

  const boutonPrincipal = {
    width: "100%",
    padding: "11px",
    border: "none",
    borderRadius: "7px",
    background: "#FFC107",
    color: "#12304A",
    fontWeight: 700,
    fontSize: "14px",
    cursor: "pointer",
  };

  return (
    <div style={{ minHeight: "100vh", background: "#F1F5F9" }}>
      <main style={{ padding: "24px" }}>
        <h1 style={{ color: "#12304A", fontSize: "26px" }}>
          Espace administrateur
        </h1>

        <p style={{ color: "#64748B", marginTop: "8px" }}>
          Bienvenue dans votre espace administrateur
        </p>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
            gap: "16px",
            marginTop: "28px",
          }}
        >
          {[
            ["Bénéficiaires", "—"],
            ["Utilisateurs", "—"],
            ["Nouveaux cas", "—"],
            ["Rendez-vous", "—"],
          ].map(([titre, valeur]) => (
            <div
              key={titre}
              style={{
                background: "#FFFFFF",
                padding: "20px",
                borderRadius: "12px",
                boxShadow: "0 3px 12px rgba(15, 23, 42, 0.06)",
              }}
            >
              <p style={{ color: "#64748B", fontSize: "13px" }}>
                {titre}
              </p>
              <strong
                style={{
                  display: "block",
                  marginTop: "10px",
                  fontSize: "26px",
                  color: "#12304A",
                }}
              >
                {valeur}
              </strong>
            </div>
          ))}
        </div>
      </main>

      {/* Voile de fond : le menu latéral reste visible */}
      <div
        onMouseDown={(e) => {
          if (e.target === e.currentTarget && !motDePasseTemporaire) {
            router.push("/admin/tableau-de-bord");
          }
        }}
        style={{
          position: "fixed",
          top: 0,
          right: 0,
          bottom: 0,
          left: "250px",
          zIndex: 1000,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "16px",
          boxSizing: "border-box",
          background: "rgba(15, 23, 42, 0.48)",
          backdropFilter: "blur(8px)",
          WebkitBackdropFilter: "blur(8px)",
        }}
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="titre-utilisateur"
          onMouseDown={(e) => e.stopPropagation()}
          style={{
            width: "9cm",
            height: "12cm",
            maxWidth: "100%",
            flexShrink: 0,
            boxSizing: "border-box",
            overflowY: "auto",
            background: "#FFFFFF",
            border: "3px solid #FFC107",
            borderRadius: "12px",
            boxShadow: "0 15px 40px rgba(0, 0, 0, 0.30)",
            color: "#1E293B",
          }}
        >
          <header
            style={{
              padding: "16px",
              background: "#FFFBEB",
              borderBottom: "1px solid #FDE68A",
            }}
          >
            <h2
              id="titre-utilisateur"
              style={{
                margin: 0,
                color: "#12304A",
                fontSize: "20px",
                textAlign: "center",
              }}
            >
              {motDePasseTemporaire
                ? "Compte créé avec succès"
                : "Nouvel utilisateur"}
            </h2>
          </header>

          {motDePasseTemporaire ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "14px",
                padding: "16px",
              }}
            >
              <p
                role="status"
                style={{
                  margin: 0,
                  color: "#15803D",
                  fontSize: "14px",
                  fontWeight: 600,
                }}
              >
                {message}
              </p>

              <p style={{ margin: 0, fontSize: "13px", lineHeight: 1.5 }}>
                Transmettez ce mot de passe temporaire au nouvel utilisateur
                de manière sécurisée. Il devra le changer à sa première
                connexion.
              </p>

              <label style={etiquette}>
                Mot de passe temporaire
              </label>

              <input
                aria-label="Mot de passe temporaire"
                readOnly
                value={motDePasseTemporaire}
                onFocus={(e) => e.currentTarget.select()}
                style={{
                  ...champ,
                  fontSize: "16px",
                  fontWeight: 700,
                  color: "#12304A",
                  letterSpacing: "1px",
                }}
              />

              <button
                type="button"
                onClick={copierMotDePasse}
                style={boutonPrincipal}
              >
                {copieReussie
                  ? "Mot de passe copié"
                  : "Copier le mot de passe"}
              </button>

              <p style={{ margin: 0, fontSize: "12px", color: "#64748B" }}>
                Conservez ce mot de passe maintenant : il ne sera pas
                enregistré en clair dans la base de données.
              </p>

              {message && !message.includes("succès") && (
                <p role="alert" style={{ color: "#B91C1C", fontSize: "13px" }}>
                  {message}
                </p>
              )}

              <button
                type="button"
                onClick={terminerEtSeDeconnecter}
                disabled={deconnexion}
                style={{
                  ...boutonPrincipal,
                  background: "#12304A",
                  color: "#FFFFFF",
                  opacity: deconnexion ? 0.7 : 1,
                }}
              >
                {deconnexion
                  ? "Déconnexion..."
                  : "Terminer et revenir à la connexion"}
              </button>
            </div>
          ) : (
            <form
              onSubmit={creerUtilisateur}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "12px",
                padding: "16px",
              }}
            >
              <div>
                <label htmlFor="nom" style={etiquette}>Nom</label>
                <input
                  id="nom"
                  style={champ}
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  maxLength={100}
                  autoComplete="family-name"
                  required
                />
              </div>

              <div>
                <label htmlFor="prenom" style={etiquette}>Prénom</label>
                <input
                  id="prenom"
                  style={champ}
                  value={prenom}
                  onChange={(e) => setPrenom(e.target.value)}
                  maxLength={100}
                  autoComplete="given-name"
                  required
                />
              </div>

              <div>
                <label htmlFor="telephone" style={etiquette}>
                  Numéro de téléphone
                </label>
                <input
                  id="telephone"
                  style={champ}
                  type="tel"
                  value={telephone}
                  onChange={(e) => setTelephone(e.target.value)}
                  maxLength={30}
                  autoComplete="tel"
                  placeholder="Ex. : 034 00 000 00"
                />
              </div>

              <div>
                <label htmlFor="email" style={etiquette}>
                  Adresse e-mail
                </label>
                <input
                  id="email"
                  style={champ}
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  maxLength={191}
                  autoComplete="email"
                  required
                />
              </div>

              <div>
                <label htmlFor="role" style={etiquette}>Fonction</label>
                <select
                  id="role"
                  style={champ}
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="INFIRMIER">Infirmier</option>
                  <option value="STAGIAIRE">Stagiaire</option>
                  <option value="ADMIN">Administrateur</option>
                </select>
              </div>

              {message && (
                <p
                  role="alert"
                  style={{
                    margin: 0,
                    overflowWrap: "anywhere",
                    fontSize: "13px",
                    color: "#B91C1C",
                  }}
                >
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={chargement}
                style={{
                  ...boutonPrincipal,
                  opacity: chargement ? 0.7 : 1,
                  cursor: chargement ? "wait" : "pointer",
                }}
              >
                {chargement ? "Enregistrement..." : "Enregistrer"}
              </button>

              <button
                type="button"
                onClick={() => router.push("/admin/tableau-de-bord")}
                style={{
                  width: "100%",
                  padding: "10px",
                  border: "1px solid #CBD5E1",
                  borderRadius: "7px",
                  background: "#FFFFFF",
                  color: "#334155",
                  fontSize: "14px",
                  cursor: "pointer",
                }}
              >
                Annuler
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
