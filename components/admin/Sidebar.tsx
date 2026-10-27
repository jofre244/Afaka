
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "../../app/LogoutButton";

const menus = [
  { titre: "Tableau de bord", symbole: "▦", href: "/admin/tableau-de-bord" },
  { titre: "Bénéficiaires", symbole: "♙", href: "/admin/beneficiaires" },
  { titre: "Utilisateurs", symbole: "♧", href: "/admin/utilisateurs" },
  { titre: "Consultations", symbole: "✚", href: "/admin/consultations" },
  { titre: "Constantes", symbole: "♥", href: "/admin/constantes" },
  { titre: "Traitements", symbole: "✚", href: "/admin/traitements" },
  { titre: "Rendez-vous", symbole: "▣", href: "/admin/rendez-vous" },
  { titre: "Rapports", symbole: "▤", href: "/admin/rapports" },
  { titre: "Paramètres", symbole: "⚙", href: "/admin/parametres" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      style={{
        width: "250px",
        minHeight: "100vh",
        flexShrink: 0,
        display: "flex",
        flexDirection: "column",
        boxSizing: "border-box",
        padding: "26px 16px",
        background: "#12304a",
        color: "#ffffff",
      }}
    >
      <h2 style={{ fontSize: "20px", margin: 0 }}>
        Gestion sanitaire
      </h2>

      <p
        style={{
          color: "#99f6e4",
          fontSize: "13px",
          marginTop: "8px",
        }}
      >
        Espace administrateur
      </p>

      <div
        style={{
          borderTop: "1px solid #2dd4bf",
          margin: "18px 0 22px",
        }}
      />

      <nav style={{ display: "flex", flexDirection: "column", gap: "7px" }}>
        {menus.map((menu) => {
          const actif = pathname === menu.href;

          return (
            <Link
              key={menu.href}
              href={menu.href}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "12px",
                borderRadius: "8px",
                background: actif ? "#14b8a6" : "transparent",
                color: "#ffffff",
                textDecoration: "none",
                fontSize: "14px",
                fontWeight: actif ? 700 : 400,
                transition: "background 0.2s ease",
              }}
            >
              <span style={{ width: "20px", textAlign: "center" }}>
                {menu.symbole}
              </span>
              {menu.titre}
            </Link>
          );
        })}
      </nav>

      <div
        style={{
          marginTop: "auto",
          paddingTop: "28px",
        }}
      >
        <LogoutButton />
      </div>
    </aside>
  );
}
