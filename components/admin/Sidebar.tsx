
"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "../../app/LogoutButton";

const menus = [
  {
    titre: "Tableau de bord",
    href: "/admin/tableau-de-bord",
    icone: "dashboard",
  },
  {
    titre: "Utilisateurs",
    href: "/admin/utilisateurs",
    icone: "users",
  },
  {
    titre: "Bénéficiaires",
    href: "/admin/beneficiaires",
    icone: "beneficiaries",
  },
  {
    titre: "Consultations",
    href: "/admin/consultations",
    icone: "consultations",
  },
  {
    titre: "Traitements",
    href: "/admin/traitements",
    icone: "traitements",
  },
  {
    titre: "Rendez-vous",
    href: "/admin/rendez-vous",
    icone: "rendezvous",
  },
  {
    titre: "Rapports et statistiques",
    href: "/admin/rapports",
    icone: "reports",
  },
  {
    titre: "Paramètres",
    href: "/admin/parametres",
    icone: "settings",
  },
];

function MenuIcon({ nom }: { nom: string }) {
  const proprietes = {
    width: 20,
    height: 20,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  switch (nom) {
    case "dashboard":
      return (
        <svg {...proprietes}>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="5" rx="1.5" />
          <rect x="14" y="12" width="7" height="9" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
        </svg>
      );

    case "users":
      return (
        <svg {...proprietes}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="10" cy="7" r="4" />
          <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );

    case "beneficiaries":
      return (
        <svg {...proprietes}>
          <circle cx="9" cy="8" r="4" />
          <path d="M2 21v-2a7 7 0 0 1 14 0v2" />
          <path d="M19 8v6M16 11h6" />
        </svg>
      );

    case "consultations":
      return (
        <svg {...proprietes}>
          <rect x="3" y="4" width="18" height="17" rx="2" />
          <path d="M8 2v4M16 2v4M3 10h18M12 13v5M9.5 15.5h5" />
        </svg>
      );
    case "traitements":
      return (
        <svg {...proprietes}>
          <rect x="3" y="8" width="18" height="8" rx="4" />
          <path d="M12 8v8" />
          <path d="M7 12h2M15 12h2" />
        </svg>
      );
    case "rendezvous":
      return (
        <svg {...proprietes}>
          <rect x="3" y="4" width="18" height="17" rx="2" />
          <path d="M16 2v4M8 2v4M3 10h18" />
          <path d="m9 15 2 2 4-4" />
        </svg>
      );

    case "reports":
      return (
        <svg {...proprietes}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
          <path d="M14 2v6h6M8 13h8M8 17h8" />
        </svg>
      );
          case "settings":
      return (
        <svg {...proprietes}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-1.7 1.7-.06-.06a1.7 1.7 0 0 0-1.88-.34 1.7 1.7 0 0 0-1.03 1.56V20h-2.4v-.2a1.7 1.7 0 0 0-1.03-1.56 1.7 1.7 0 0 0-1.88.34l-.06.06-1.7-1.7.06-.06A1.7 1.7 0 0 0 8.4 15a1.7 1.7 0 0 0-1.56-1.03H6v-2.4h.84A1.7 1.7 0 0 0 8.4 10a1.7 1.7 0 0 0-.34-1.88L8 8.06l1.7-1.7.06.06a1.7 1.7 0 0 0 1.88.34 1.7 1.7 0 0 0 1.03-1.56V5h2.4v.2a1.7 1.7 0 0 0 1.03 1.56 1.7 1.7 0 0 0 1.88-.34l.06-.06 1.7 1.7-.06.06A1.7 1.7 0 0 0 19.4 10a1.7 1.7 0 0 0 1.56 1.03h.04v2.4h-.04A1.7 1.7 0 0 0 19.4 15Z" />
        </svg>
      );

    default:
      return null;
  }
}

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      className="adminSidebar"
      style={{
        width: 228,
        minWidth: 228,
        height: "100dvh",
        minHeight: 0,
        flexShrink: 0,
        display: "flex",
        flexDirection: "column",
        boxSizing: "border-box",
        padding: "18px 12px 14px",
        overflowY: "auto",
        overflowX: "hidden",
        background: "rgba(255, 248, 231, 0.97)",
        color: "#7E172A",
        borderRight: "1px solid #E6C66B",
        boxShadow: "3px 0 18px rgba(74, 38, 48, 0.04)",
      }}
    >
      {/* Logo et identité de l'application */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "2px 7px",
        }}
      >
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

        <div style={{ minWidth: 0 }}>
          <h2
            style={{
              margin: 0,
              fontSize: 21,
              fontWeight: 900,
              letterSpacing: 1,
              lineHeight: 1.2,
              color: "#AD2039",
            }}
          >
            AFAKA
          </h2>

          <p
            style={{
              margin: "4px 0 0",
              color: "#8B6A19",
              fontSize: 10,
              fontWeight: 700,
              lineHeight: 1.3,
            }}
          >
            Espace administrateur
          </p>
        </div>
      </div>

      <div
        style={{
          height: 1,
          background: "#E6C66B",
          margin: "17px 4px 16px",
          flexShrink: 0,
        }}
      />

      <p
        style={{
          margin: "0 10px 9px",
          color: "#987A7F",
          fontSize: 10,
          fontWeight: 800,
          letterSpacing: 1.1,
          textTransform: "uppercase",
        }}
      >
        Menu principal
      </p>

      <nav
        aria-label="Navigation administrateur"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 5,
        }}
      >
        {menus.map((menu) => {
          const actif =
            pathname === menu.href ||
            (menu.href !== "/admin/tableau-de-bord" &&
              pathname.startsWith(menu.href + "/"));

          return (
            <Link
              key={menu.href}
              href={menu.href}
              aria-current={actif ? "page" : undefined}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 11,
                minHeight: 42,
                padding: "9px 11px",
                borderRadius: 10,
                boxSizing: "border-box",
                background: actif
                  ? "linear-gradient(135deg, #AD2039, #86172C)"
                  : "transparent",
                color: actif ? "#FFFFFF" : "#6E3440",
                textDecoration: "none",
                fontSize: 12,
                fontWeight: actif ? 700 : 600,
                border: actif
                  ? "1px solid rgba(230, 198, 107, 0.8)"
                  : "1px solid transparent",
                boxShadow: actif
                  ? "0 4px 10px rgba(173, 32, 57, 0.15)"
                  : "none",
                transition:
                  "background 0.18s ease, color 0.18s ease, transform 0.18s ease",
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 24,
                  height: 24,
                  flexShrink: 0,
                  color: actif ? "#FFD66B" : "#AD2039",
                }}
              >
                <MenuIcon nom={menu.icone} />
              </span>

              <span style={{ flex: 1 }}>{menu.titre}</span>

              {actif && (
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#FFD66B"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m9 18 6-6-6-6" />
                </svg>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Déconnexion en bas de la barre latérale */}
      <div
        style={{
          marginTop: "auto",
          paddingTop: 16,
          flexShrink: 0,
        }}
      >
        <div
          style={{
            height: 1,
            background: "#E6C66B",
            margin: "0 4px 12px",
          }}
        />

        <LogoutButton />
      </div>
    </aside>
  );
}