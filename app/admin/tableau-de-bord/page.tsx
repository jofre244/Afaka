
import Link from "next/link";
import { prisma } from "../../../lib/prisma";

export const dynamic = "force-dynamic";

export default async function TableauDeBordPage() {
  const debutJour = new Date();
  debutJour.setHours(0, 0, 0, 0);

  const [
    totalBeneficiaires,
    totalUtilisateurs,
    nouveauxCas,
    rendezVousProgrammes,
  ] = await Promise.all([
    prisma.beneficiaire.count({
      where: { statut: "ACTIF" },
    }),

    prisma.utilisateur.count({
      where: { actif: true },
    }),

    prisma.casSanitaire.count({
      where: { statut: "NOUVEAU" },
    }),

    prisma.rendezVous.count({
      where: {
        statut: "PLANIFIE",
        dateHeure: { gte: debutJour },
      },
    }),
  ]);

  const statistiques = [
    {
      titre: "Bénéficiaires",
      valeur: totalBeneficiaires,
      description: "Bénéficiaires actifs",
      symbole: "♙",
      href: "/admin/beneficiaires",
    },
    {
      titre: "Utilisateurs",
      valeur: totalUtilisateurs,
      description: "Comptes du personnel actifs",
      symbole: "♧",
      href: "/admin/utilisateurs",
    },
    {
      titre: "Nouveaux cas",
      valeur: nouveauxCas,
      description: "Cas sanitaires à examiner",
      symbole: "✚",
      href: "/admin/consultations",
    },
    {
      titre: "Rendez-vous",
      valeur: rendezVousProgrammes,
      description: "Rendez-vous programmés à venir",
      symbole: "▣",
      href: "/admin/rendez-vous",
    },
  ];

  return (
    <div
      style={{
        width: "100%",
        maxWidth: "100%",
        minWidth: 0,
        margin: 0,
        padding: 0,
        color: "#4A2630",
        overflowWrap: "anywhere",
      }}
    >
      <section
        style={{
          width: "100%",
          padding: "clamp(16px, 3vw, 28px)",
          borderRadius: 14,
          border: "1px solid #E6C66B",
          borderLeft: "6px solid #AD2039",
          background: "#FFF8E7",
          marginBottom: 18,
          boxSizing: "border-box",
        }}
      >
        <h1
          style={{
            margin: 0,
            color: "#AD2039",
            fontSize: "clamp(22px, 3vw, 30px)",
          }}
        >
          Espace administrateur
        </h1>
      </section>

      <section
        style={{
          width: "100%",
          padding: "clamp(16px, 3vw, 28px)",
          borderRadius: 14,
          border: "1px solid #E6C66B",
          background: "#FFFFFF",
          marginBottom: 28,
          boxSizing: "border-box",
        }}
      >
        <h2
          style={{
            margin: 0,
            fontSize: "clamp(18px, 2.5vw, 24px)",
            lineHeight: 1.5,
            color: "#AD2039",
          }}
        >
          Bienvenue dans votre espace administrateur
        </h2>

        <p
          style={{
            margin: "12px 0 0",
            color: "#72535A",
            fontSize: 15,
            lineHeight: 1.8,
          }}
        >
          Gérez les utilisateurs et supervisez le suivi sanitaire
          des bénéficiaires depuis cet espace.
        </p>
      </section>

      <section style={{ width: "100%", minWidth: 0 }}>
        <h2
          style={{
            fontSize: 20,
            marginBottom: 16,
            color: "#AD2039",
          }}
        >
          Vue générale
        </h2>

        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit, minmax(min(100%, 210px), 1fr))",
            gap: 16,
            width: "100%",
            minWidth: 0,
          }}
        >
          {statistiques.map((stat) => (
            <Link
              key={stat.titre}
              href={stat.href}
              style={{
                display: "block",
                minWidth: 0,
                padding: 20,
                borderRadius: 12,
                background: "#FFFFFF",
                border: "1px solid #E6C66B",
                borderLeft: "4px solid #AD2039",
                textDecoration: "none",
                color: "#4A2630",
                boxSizing: "border-box",
                overflowWrap: "anywhere",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 8,
                  minWidth: 0,
                }}
              >
                <h3
                  style={{
                    fontSize: 15,
                    color: "#72535A",
                    margin: 0,
                  }}
                >
                  {stat.titre}
                </h3>

                <span
                  style={{
                    fontSize: 23,
                    color: "#AD2039",
                    flexShrink: 0,
                  }}
                >
                  {stat.symbole}
                </span>
              </div>

              <p
                style={{
                  fontSize: 28,
                  fontWeight: 700,
                  margin: "16px 0 8px",
                  color: "#AD2039",
                }}
              >
                {stat.valeur}
              </p>

              <p
                style={{
                  fontSize: 13,
                  color: "#72535A",
                  margin: 0,
                  lineHeight: 1.6,
                }}
              >
                {stat.description}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section style={{ marginTop: 28, minWidth: 0 }}>
        <h2
          style={{
            fontSize: 20,
            marginBottom: 14,
            color: "#AD2039",
          }}
        >
          À retenir
        </h2>

        <div
          style={{
            width: "100%",
            minWidth: 0,
            background: "#FFF8E7",
            border: "1px solid #E6C66B",
            borderRadius: 12,
            padding: 20,
            color: "#72535A",
            lineHeight: 1.8,
            boxSizing: "border-box",
          }}
        >
          Les statistiques sont récupérées directement depuis
          la base de données de Gestion sanitaire.
        </div>
      </section>
    </div>
  );
}