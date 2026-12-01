
import Link from "next/link";
import Icone from "../infirmier/Icone";
import styles from "../infirmier/infirmier.module.css";

const modules = [
  {
    titre: "Bénéficiaires",
    description:
      "Consulter les dossiers des bénéficiaires autorisés.",
    href: "/stagiaire/beneficiaires",
    icone: "beneficiaires" as const,
    action: "Consulter les dossiers",
  },
  {
    titre: "Consultations",
    description:
      "Participer à l'enregistrement et au suivi des consultations.",
    href: "/stagiaire/consultations",
    icone: "consultations" as const,
    action: "Voir les consultations",
  },
  {
    titre: "Constantes",
    description:
      "Consulter et participer au suivi des mesures de santé.",
    href: "/stagiaire/constantes",
    icone: "constantes" as const,
    action: "Suivre les constantes",
  },
  {
    titre: "Traitements",
    description:
      "Consulter les informations relatives aux traitements.",
    href: "/stagiaire/traitements",
    icone: "traitements" as const,
    action: "Voir les traitements",
  },
  {
    titre: "Rendez-vous",
    description:
      "Consulter les rendez-vous des bénéficiaires.",
    href: "/stagiaire/rendez-vous",
    icone: "rendezvous" as const,
    action: "Voir les rendez-vous",
  },
  {
    titre: "Suivi des activités",
    description:
      "Retrouver les activités réalisées pendant votre stage.",
    href: "/stagiaire/activites",
    icone: "consultations" as const,
    action: "Voir les activités",
  },
  {
    titre: "Observations",
    description:
      "Préparer et consulter les observations de stage.",
    href: "/stagiaire/observations",
    icone: "constantes" as const,
    action: "Voir les observations",
  },
  {
    titre: "Suivi sanitaire",
    description:
      "Participer au suivi de l'état de santé des bénéficiaires.",
    href: "/stagiaire/beneficiaires",
    icone: "sante" as const,
    action: "Accéder au suivi",
  },
];

export default function StagiairePage() {
  return (
    <>
      <section className={styles.bienvenue}>
        <div className={styles.badgeBienvenue}>
          <Icone nom="sante" taille={16} />
          Votre espace de formation
        </div>

        <h2>Bienvenue dans votre espace stagiaire</h2>

        <p>
          Retrouvez vos activités de formation et participez au suivi
          des bénéficiaires dans le respect des autorisations accordées
          par le centre associatif AFAKA.
        </p>
      </section>

      <section aria-labelledby="titre-modules">
        <div className={styles.titreSection}>
          <div>
            <h2 id="titre-modules">Vos modules de travail</h2>
            <p>
              Choisissez une rubrique pour poursuivre votre activité.
            </p>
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
          Les informations sanitaires des bénéficiaires sont
          confidentielles. Les actions du stagiaire doivent respecter
          les autorisations accordées par le centre AFAKA.
        </div>
      </div>
    </>
  );
}