
import Link from "next/link";
import Icone from "./Icone";
import styles from "./infirmier.module.css";

const modules = [
  {
    titre: "Bénéficiaires",
    description:
      "Consulter les dossiers et retrouver les bénéficiaires du centre.",
    href: "/infirmier/beneficiaires",
    icone: "beneficiaires" as const,
    action: "Consulter les dossiers",
  },
  {
    titre: "Consultations",
    description:
      "Accéder aux consultations et assurer le suivi des visites sanitaires.",
    href: "/infirmier/consultations",
    icone: "consultations" as const,
    action: "Voir les consultations",
  },
  {
    titre: "Constantes",
    description:
      "Préparer le suivi des mesures de santé des bénéficiaires.",
    href: "/infirmier/constantes",
    icone: "constantes" as const,
    action: "Suivre les constantes",
  },
  {
    titre: "Traitements",
    description:
      "Retrouver les informations relatives aux traitements prescrits.",
    href: "/infirmier/traitements",
    icone: "traitements" as const,
    action: "Voir les traitements",
  },
  {
    titre: "Rendez-vous",
    description:
      "Organiser les rendez-vous et faciliter le suivi sanitaire.",
    href: "/infirmier/rendez-vous",
    icone: "rendezvous" as const,
    action: "Gérer les rendez-vous",
  },
    {
    titre: "Rapports",
    description:
      "Consulter vos rapports d'activité et suivre vos statistiques sanitaires.",
    href: "/infirmier/rapports",
    icone: "rapports" as const,
    action: "Consulter mes rapports",
  },
  {
    titre: "Suivi sanitaire",
    description:
      "Préparer le suivi de l'état de santé et des antécédents des bénéficiaires.",
    href: "/infirmier/beneficiaires",
    icone: "sante" as const,
    action: "Accéder au suivi",
  },
];

export default function InfirmierPage() {
  return (
    <>
      <section className={styles.bienvenue}>
        <div className={styles.badgeBienvenue}>
          <Icone nom="sante" taille={16} />
          Votre espace de travail
        </div>

        <h2>Bienvenue dans votre espace infirmier</h2>

        <p>
          Gérez les dossiers des bénéficiaires et assurez le suivi de
          leur état de santé au sein du centre associatif AFAKA.
          Retrouvez vos différents modules depuis cet espace.
        </p>
      </section>

      <section aria-labelledby="titre-modules">
        <div className={styles.titreSection}>
          <div>
            <h2 id="titre-modules">Vos modules de travail</h2>
            <p>Choisissez une rubrique pour poursuivre votre travail.</p>
          </div>
        </div>

        <div className={styles.grille}>
          {modules.map((module) => (
            <Link
              href={module.href}
              key={module.titre}
              className={styles.carte}
            >
              <div className={styles.carteIcone}>
                <Icone nom={module.icone} taille={27} />
              </div>

              <h3>{module.titre}</h3>
              <p>{module.description}</p>

              <div className={styles.carteBas}>
                <span>{module.action}</span>
                <span className={styles.fleche} aria-hidden="true">
                  <Icone nom="dashboard" taille={15} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <div className={styles.info}>
        <span className={styles.infoIcone}>
          <Icone nom="sante" taille={22} />
        </span>
        <div>
          <strong>À savoir</strong>
          <br />
          Cet espace constitue la page d'accueil de l'infirmier. Les
          modules seront reliés progressivement à la base de données
          existante, sans modifier le fonctionnement de la connexion.
        </div>
      </div>
    </>
  );
}