
import {
  createHmac,
  timingSafeEqual,
} from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export const runtime = "nodejs";

// Vérifier la session administrateur
function verifierSession(token: string | undefined, secret: string) {
  if (!token) return null;

  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;

    const [payload, signature] = parts;

    const signatureAttendue = createHmac("sha256", secret)
      .update(payload)
      .digest("base64url");

    const recue = Buffer.from(signature);
    const attendue = Buffer.from(signatureAttendue);

    if (
      recue.length !== attendue.length ||
      !timingSafeEqual(recue, attendue)
    ) {
      return null;
    }

    const donnees = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    );

    if (
      typeof donnees.id !== "number" ||
      typeof donnees.email !== "string" ||
      donnees.role !== "ADMIN" ||
      typeof donnees.expiresAt !== "number" ||
      donnees.expiresAt <= Date.now()
    ) {
      return null;
    }

    return {
      id: donnees.id,
      email: donnees.email,
    };
  } catch {
    return null;
  }
}

// Vérifier que l'administrateur est actif
async function verifierAdministrateur(request: NextRequest) {
  const secret = process.env.AUTH_SECRET;

  if (!secret || secret.length < 32) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { message: "Configuration de sécurité incorrecte." },
        { status: 500 }
      ),
    };
  }

  const session = verifierSession(
    request.cookies.get("auth_session")?.value,
    secret
  );

  if (!session) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { message: "Connexion administrateur requise." },
        { status: 401 }
      ),
    };
  }

  const utilisateur = await prisma.utilisateur.findUnique({
    where: { id: session.id },
    select: {
      id: true,
      email: true,
      role: true,
      actif: true,
    },
  });

  if (
    !utilisateur ||
    !utilisateur.actif ||
    utilisateur.role !== "ADMIN" ||
    utilisateur.email !== session.email
  ) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { message: "Accès réservé à un administrateur actif." },
        { status: 403 }
      ),
    };
  }

  return { ok: true as const };
}

// Valider une date au format AAAA-MM-JJ
function lireDate(valeur: string | null, finJournee = false): Date | null {
  if (!valeur) return null;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(valeur)) {
    throw new Error("Format de date invalide.");
  }

  const date = new Date(
    `${valeur}T${finJournee ? "00:00:00" : "00:00:00"}.000Z`
  );

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== valeur
  ) {
    throw new Error("Date invalide.");
  }

  return date;
}

// GET : récupérer les statistiques
export async function GET(request: NextRequest) {
  try {
    const verification = await verifierAdministrateur(request);

    if (!verification.ok) {
      return verification.response;
    }

    const params = request.nextUrl.searchParams;

    const debut = lireDate(params.get("debut"));
    const fin = lireDate(params.get("fin"));

    if (debut && fin && debut > fin) {
      return NextResponse.json(
        { message: "La date de début doit précéder la date de fin." },
        { status: 400 }
      );
    }

    // La date de fin est incluse dans la période.
    const finExclusive = fin
      ? new Date(fin.getTime() + 24 * 60 * 60 * 1000)
      : undefined;

    function filtreDate(champ: string) {
      return {
        ...(debut || finExclusive
          ? {
              [champ]: {
                ...(debut ? { gte: debut } : {}),
                ...(finExclusive ? { lt: finExclusive } : {}),
              },
            }
          : {}),
      };
    }

    const filtreBeneficiaire = filtreDate("createdAt");
    const filtreConsultation = filtreDate("dateConsultation");
    const filtreTraitement = filtreDate("dateDebut");
    const filtreRendezVous = filtreDate("dateHeure");
    const filtreCas = filtreDate("dateOuverture");
    const filtreConstante = filtreDate("dateMesure");

    const [
      totalBeneficiaires,
      beneficiairesActifs,
      beneficiairesInactifs,
      beneficiairesParSexe,
      totalConsultations,
      totalTraitements,
      traitementsActifs,
      traitementsTermines,
      montantTraitements,
      totalRendezVous,
      rendezVousParStatut,
      totalCas,
      casParStatut,
      totalConstantes,
    ] = await Promise.all([
      prisma.beneficiaire.count({
        where: filtreBeneficiaire,
      }),

      prisma.beneficiaire.count({
        where: {
          ...filtreBeneficiaire,
          statut: "ACTIF",
        },
      }),

      prisma.beneficiaire.count({
        where: {
          ...filtreBeneficiaire,
          statut: "INACTIF",
        },
      }),

      prisma.beneficiaire.groupBy({
        by: ["sexe"],
        where: filtreBeneficiaire,
        _count: { _all: true },
      }),

      prisma.consultation.count({
        where: filtreConsultation,
      }),

      prisma.traitement.count({
        where: filtreTraitement,
      }),

      prisma.traitement.count({
        where: {
          ...filtreTraitement,
          actif: true,
        },
      }),

      prisma.traitement.count({
        where: {
          ...filtreTraitement,
          actif: false,
        },
      }),

      prisma.traitement.aggregate({
        where: filtreTraitement,
        _sum: {
          prixTotal: true,
        },
      }),

      prisma.rendezVous.count({
        where: filtreRendezVous,
      }),

      prisma.rendezVous.groupBy({
        by: ["statut"],
        where: filtreRendezVous,
        _count: { _all: true },
      }),

      prisma.casSanitaire.count({
        where: filtreCas,
      }),

      prisma.casSanitaire.groupBy({
        by: ["statut"],
        where: filtreCas,
        _count: { _all: true },
      }),

      prisma.constante.count({
        where: filtreConstante,
      }),
    ]);

    return NextResponse.json({
      periode: {
        debut: params.get("debut") || null,
        fin: params.get("fin") || null,
      },

      beneficiaires: {
        total: totalBeneficiaires,
        actifs: beneficiairesActifs,
        inactifs: beneficiairesInactifs,
        parSexe: beneficiairesParSexe.map((item) => ({
          sexe: item.sexe,
          total: item._count._all,
        })),
      },

      consultations: {
        total: totalConsultations,
      },

      traitements: {
        total: totalTraitements,
        actifs: traitementsActifs,
        termines: traitementsTermines,
        depensesEnregistrees: Number(
          montantTraitements._sum.prixTotal ?? 0
        ),
      },

      rendezVous: {
        total: totalRendezVous,
        parStatut: rendezVousParStatut.map((item) => ({
          statut: item.statut,
          total: item._count._all,
        })),
      },

      casSanitaires: {
        total: totalCas,
        parStatut: casParStatut.map((item) => ({
          statut: item.statut,
          total: item._count._all,
        })),
      },

      constantes: {
        total: totalConstantes,
      },
    });
  } catch (error) {
    if (error instanceof Error) {
      if (
        error.message === "Format de date invalide." ||
        error.message === "Date invalide."
      ) {
        return NextResponse.json(
          { message: error.message },
          { status: 400 }
        );
      }
    }

    console.error("Erreur de chargement des rapports :", error);

    return NextResponse.json(
      { message: "Impossible de charger les statistiques." },
      { status: 500 }
    );
  }
}