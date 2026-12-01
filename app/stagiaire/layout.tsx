
"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import LogoutButton from "../LogoutButton";
import Icone from "../infirmier/Icone";
import styles from "../infirmier/infirmier.module.css";

const menus = [
  {
    titre: "Tableau de bord",
    href: "/stagiaire",
    icone: "dashboard" as const,
  },
  {
    titre: "Consultations",
    href: "/stagiaire/consultations",
    icone: "consultations" as const,
  },
  {
    titre: "Constantes",
    href: "/stagiaire/constantes",
    icone: "constantes" as const,
  },
  {
    titre: "Traitements",
    href: "/stagiaire/traitements",
    icone: "traitements" as const,
  },
   {
    titre: "Rendez-vous",
    href: "/stagiaire/rendez-vous",
    icone: "rendezvous" as const,
  },
  {
    titre: "Journal de stage",
    href: "/stagiaire/activites",
    icone: "consultations" as const,
  },
];

export default function StagiaireLayout({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className={styles.espace}>
      <aside className={styles.sidebar}>
        <div className={styles.logoTitre}>
          <Image
  src="/logo-mondobimbi.png"
  alt="Logo Mondobimbi"
  width={46}
  height={46}
  priority
  style={{
    width: 46,
    height: 46,
    objectFit: "contain",
    flexShrink: 0,
  }}
/>
          <div>
            <strong>AFAKA</strong>
            <span>Espace stagiaire</span>
          </div>
        </div>

        <p className={styles.titreMenu}>MENU PRINCIPAL</p>

        <nav className={styles.navigation}>
          {menus.map((menu) => {
            const actif =
              menu.href === "/stagiaire"
                ? pathname === "/stagiaire"
                : pathname.startsWith(menu.href);

            return (
              <Link
                key={menu.href}
                href={menu.href}
                className={`${styles.lien} ${
                  actif ? styles.lienActif : ""
                }`}
              >
                <span className={styles.iconeLien}>
                  <Icone nom={menu.icone} taille={20} />
                </span>
                <span>{menu.titre}</span>
              </Link>
            );
          })}
        </nav>

        <div className={styles.basSidebar}>
          <LogoutButton />
        </div>
      </aside>

      <div className={styles.principal}>
        <header className={styles.entete}>
          <div className={styles.enteteTexte}>
            <span className={styles.surtitre}>
              AFAKA · Gestion sanitaire
            </span>
            <h1>Espace stagiaire</h1>
          </div>

          <div className={styles.enteteDroite}>
            <span>Consultation des dossiers</span>
            <span className={styles.pastilleSante}>
              <Icone nom="sante" taille={18} />
            </span>
          </div>
        </header>

        <main className={styles.contenu}>{children}</main>
      </div>
    </div>
  );
}