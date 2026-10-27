
import Link from "next/link";

const statistiques = [
  {
    titre: "Bénéficiaires",
    valeur: "—",
    description: "Nombre total de bénéficiaires",
    symbole: "♙",
    href: "/admin/beneficiaires",
  },
  {
    titre: "Utilisateurs",
    valeur: "—",
    description: "Comptes du personnel",
    symbole: "♧",
    href: "/admin/utilisateurs",
  },
  {
    titre: "Nouveaux cas",
    valeur: "—",
    description: "Cas sanitaires à examiner",
    symbole: "✚",
    href: "/admin/consultations",
  },
  {
    titre: "Rendez-vous",
    valeur: "—",
    description: "Rendez-vous programmés",
    symbole: "▣",
    href: "/admin/rendez-vous",
  },
];

export default function TableauDeBordPage() {
  return (
    <main
      style={{
        padding: "30px",
        minWidth: 0,
      }}
    >
      <header
        style={{
          background: "#12304a",
          color: "#ffffff",
          padding: "26px 28px",
          borderRadius: "14px",
          borderLeft: "6px solid #14b8a6",
          marginBottom: "18px",
          boxShadow: "0 5px 16px rgba(15, 23, 42, 0.12)",
        }}
      >
        <h1 style={{ margin: 0, fontSize: "28px", fontWeight: 700 }}>
          Espace administrateur
        </h1>
      </header>

      <section
        style={{
          background: "#ffffff",
          padding: "26px 28px",
          borderRadius: "14px",
          border: "1px solid #cbd5e1",
          borderLeft: "6px solid #14b8a6",
          marginBottom: "30px",
          boxShadow: "0 4px 14px rgba(15, 23, 42, 0.06)",
        }}
      >
        <h2
          style={{
            margin: 0,
            fontSize: "23px",
            lineHeight: 1.5,
            color: "#12304a",
          }}
        >
          Bienvenue dans votre espace administrateur
        </h2>

        <p
          style={{
            margin: "12px 0 0",
            color: "#64748b",
            fontSize: "15px",
            lineHeight: 1.8,
          }}
        >
          Gérez les utilisateurs et supervisez le système de suivi
          sanitaire des bénéficiaires depuis cet espace.
        </p>
      </section>

      <section>
        <h2
          style={{
            fontSize: "20px",
            marginBottom: "18px",
            color: "#12304a",
          }}
        >
          Vue générale
        </h2>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: "18px",
          }}
        >
          {statistiques.map((stat) => (
            <Link
              key={stat.titre}
              href={stat.href}
              style={{
                display: "block",
                background: "#ffffff",
                padding: "22px",
                borderRadius: "12px",
                boxShadow: "0 2px 8px rgba(0,0,0,0.05)",
                borderLeft: "4px solid #14b8a6",
                textDecoration: "none",
                color: "#12304a",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "10px",
                }}
              >
                <h3
                  style={{
                    fontSize: "15px",
                    color: "#64748b",
                    margin: 0,
                  }}
                >
                  {stat.titre}
                </h3>

                <span style={{ fontSize: "25px" }}>{stat.symbole}</span>
              </div>

              <p
                style={{
                  fontSize: "30px",
                  fontWeight: "bold",
                  margin: "18px 0 8px",
                }}
              >
                {stat.valeur}
              </p>

              <p
                style={{
                  fontSize: "13px",
                  color: "#64748b",
                  margin: 0,
                }}
              >
                {stat.description}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section style={{ marginTop: "32px" }}>
        <h2
          style={{
            fontSize: "20px",
            marginBottom: "18px",
            color: "#12304a",
          }}
        >
          À retenir
        </h2>

        <div
          style={{
            background: "#ffffff",
            border: "1px solid #e2e8f0",
            borderRadius: "12px",
            padding: "22px",
            color: "#64748b",
            lineHeight: 1.8,
          }}
        >
          Les statistiques seront reliées à la base de données afin
          d’afficher les nombres réels de bénéficiaires, d’utilisateurs,
          de nouveaux cas et de rendez-vous.
        </div>
      </section>
    </main>
  );
}
