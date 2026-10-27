
"use client";


import Image from "next/image";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import styles from "./connexion.module.css";

export default function ConnexionPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [chargement, setChargement] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setChargement(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(
          data.message || data.error || "Identifiants incorrects."
        );
        return;
      }

     router.push(data.redirectTo || "/");
router.refresh();
    } catch {
      setMessage("Impossible de contacter le serveur.");
    } finally {
      setChargement(false);
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.background} aria-hidden="true" />
      <div className={styles.voile} aria-hidden="true" />

      <section className={styles.contenu}>
        <header className={styles.entete}>
          <div className={styles.identite}>
            <Image
              src="/logo-mondobimbi.png"
              alt="Logo AFAKA"
              width={150}
              height={110}
              priority
              className={styles.logo}
            />

            <div className={styles.nomOrganisation}>
              <h2>AFAKA</h2>
            </div>
          </div>
        </header>

        <form className={styles.formulaire} onSubmit={handleSubmit}>
          <div className={styles.formulaireEntete}>
            <h2>connexion</h2>
          </div>

         

{/* Champ adresse e-mail */}
<div className={styles.champAvecIcone}>
  <svg
    className={styles.iconeChamp}
    viewBox="0 0 24 24"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3 7 9 6 9-6" />
  </svg>

  <input
    type="email"
    name="email"
    aria-label="Adresse e-mail"
    autoComplete="email"
    value={email}
    onChange={(e) => setEmail(e.target.value)}
    required
  />
</div>

{/* Champ mot de passe */}
<div className={styles.champAvecIcone}>
  <svg
    className={styles.iconeChamp}
    viewBox="0 0 24 24"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="4" y="10" width="16" height="11" rx="2" />
    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
  </svg>

  <input
    type="password"
    name="password"
    aria-label="Mot de passe"
    autoComplete="current-password"
    value={password}
    onChange={(e) => setPassword(e.target.value)}
    required
  />
</div>


          {message && (
            <p className={styles.erreur} role="alert">
              {message}
            </p>
          )}

          <button
            className={styles.bouton}
            type="submit"
            disabled={chargement}
          >
            {chargement ? "Connexion en cours..." : "Se connecter"}
            {!chargement && <span> →</span>}
          </button>
        </form>

      <div className={styles.signature}>
  <h1>
    Ankizy <span>salama</span>
  </h1>
</div>
      </section>
    </main>
  );
}
