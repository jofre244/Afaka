"use client";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import LogoutButton from "../LogoutButton";
import Icone from "./Icone";
import styles from "./infirmier.module.css";
import { usePathname } from "next/navigation";

const menus = [
  {
    titre: "Tableau de bord",
    href: "/infirmier",
    icone: "dashboard" as const,
  },
  {
    titre: "Bénéficiaires",
    href: "/infirmier/beneficiaires",
    icone: "beneficiaires" as const,
  },
  {
    titre: "Consultations",
    href: "/infirmier/consultations",
    icone: "consultations" as const,
  },
  {
    titre: "Constantes",
    href: "/infirmier/constantes",
    icone: "constantes" as const,
  },
  {
    titre: "Traitements",
    href: "/infirmier/traitements",
    icone: "traitements" as const,
  },
  {
    titre: "Rendez-vous",
    href: "/infirmier/rendez-vous",
    icone: "rendezvous" as const,
  },
    {
    titre: "Rapports",
    href: "/infirmier/rapports",
    icone: "rapports" as const,
  },
];

export default function InfirmierLayout({
  children,
}: {
  children: ReactNode;
}) {
  const chemin = usePathname();

  return (
    <div className={styles.espace}>
      {/* SIDEBAR */}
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
            <h2>AFAKA</h2>
            <p>Espace infirmier</p>
          </div>
        </div>

        <p className={styles.titreMenu}>Menu principal</p>

        <nav
          className={styles.navigation}
          aria-label="Menu infirmier"
        >
        {menus.map((menu) => {
  const actif =
    chemin === menu.href ||
    (menu.href !== "/infirmier" &&
      chemin.startsWith(menu.href));

  return (
    <Link
      key={menu.href}
      className={`${styles.lien} ${
        actif ? styles.lienActif : ""
      }`}
      href={menu.href}
      aria-current={actif ? "page" : undefined}
    >
      <span className={styles.iconeLien}>
        <Icone nom={menu.icone} />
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

      {/* ZONE PRINCIPALE */}
      <div className={styles.principal}>
        {/* NAVBAR FIXE */}
        <header className={styles.entete}>
          <div className={styles.enteteTexte}>
            <span className={styles.surtitre}>
              AFAKA · Gestion sanitaire
            </span>

            <h1>Espace infirmier</h1>
          </div>

          <div className={styles.enteteDroite}>
            <div className={styles.pastilleSante}>
              <Icone nom="sante" taille={23} />
            </div>

            <span>Suivi des bénéficiaires</span>
          </div>
        </header>

        {/* CONTENU DES PAGES : DÉFILEMENT INDÉPENDANT */}
        <main className={styles.contenu}>
          {children}
        </main>
      </div>
    </div>
  );
}