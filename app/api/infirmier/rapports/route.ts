
import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export const runtime = "nodejs";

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
      donnees.role !== "INFIRMIER" ||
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

async function verifierAcces(request: NextRequest) {
  const secret = process.env.AUTH_SECRET;

  if (!secret || secret.length < 32) {
    return {
      erreur: NextResponse.json(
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
      erreur: NextResponse.json(
        { message: "Connexion infirmière requise." },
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
    utilisateur.email !== session.email ||
    utilisateur.role !== "INFIRMIER"
  ) {
    return {
      erreur: NextResponse.json(
        { message: "Accès réservé aux infirmières actives." },
        { status: 403 }
      ),
    };
  }

  return { utilisateur };
}

function lireDate(valeur: string | null): Date | null {
  if (!valeur) return null;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(valeur)) {
    throw new Error("Format de date invalide.");
  }

  const date = new Date(`${valeur}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== valeur
  ) {
    throw new Error("Date invalide.");
  }

  return date;
}

export async function GET(request: NextRequest) {
  try {
    const verification = await verifierAcces(request);

    if ("erreur" in verification) {
      return verification.erreur;
    }

    const utilisateurId = verification.utilisateur.id;
    const params = request.nextUrl.searchParams;

    const debut = lireDate(params.get("debut"));
    const fin = lireDate(params.get("fin"));

    if (debut && fin && debut > fin) {
      return NextResponse.json(
        {
          message: "La date de début doit précéder la date de fin.",
        },
        { status: 400 }
      );
    }

    const finExclusive = fin
      ? new Date(fin.getTime() + 24 * 60 * 60 * 1000)
      : undefined;

    const plageDate = {
      ...(debut ? { gte: debut } : {}),
      ...(finExclusive ? { lt: finExclusive } : {}),
    };

    const filtreBeneficiaire = {
      createurId: utilisateurId,
    };

    const filtreNouveauxBeneficiaires = {
      ...filtreBeneficiaire,
      ...(debut || finExclusive ? { createdAt: plageDate } : {}),
    };

    const filtreConsultation = {
      createurId: utilisateurId,
      ...(debut || finExclusive
        ? { dateConsultation: plageDate }
        : {}),
    };

    const filtreConstante = {
      createurId: utilisateurId,
      ...(debut || finExclusive ? { dateMesure: plageDate } : {}),
    };

    const filtreTraitement = {
      createurId: utilisateurId,
      ...(debut || finExclusive ? { dateDebut: plageDate } : {}),
    };

    const filtreRendezVous = {
      createurId: utilisateurId,
      ...(debut || finExclusive ? { dateHeure: plageDate } : {}),
    };

    const filtreCasSanitaire = {
      ...(debut || finExclusive ? { dateOuverture: plageDate } : {}),
      beneficiaire: {
        createurId: utilisateurId,
      },
    };

    const [
      totalBeneficiaires,
      beneficiairesActifs,
      beneficiairesInactifs,
      nouveauxBeneficiaires,
      beneficiairesParSexe,
      totalConsultations,
      consultations,
      totalCasSanitaires,
      casParStatut,
      totalConstantes,
      totalTraitements,
      traitementsActifs,
      traitementsTermines,
      montantTraitements,
      totalRendezVous,
      rendezVousParStatut,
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

      prisma.beneficiaire.count({
        where: filtreNouveauxBeneficiaires,
      }),

      prisma.beneficiaire.groupBy({
        by: ["sexe"],
        where: filtreBeneficiaire,
        _count: {
          _all: true,
        },
      }),

      prisma.consultation.count({
        where: filtreConsultation,
      }),

      prisma.consultation.findMany({
        where: filtreConsultation,
        select: {
          dateConsultation: true,
        },
        orderBy: {
          dateConsultation: "asc",
        },
      }),

      prisma.casSanitaire.count({
        where: filtreCasSanitaire,
      }),

      prisma.casSanitaire.groupBy({
        by: ["statut"],
        where: filtreCasSanitaire,
        _count: {
          _all: true,
        },
      }),

      prisma.constante.count({
        where: filtreConstante,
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
        _count: {
          _all: true,
        },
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
        nouveaux: nouveauxBeneficiaires,
        parSexe: beneficiairesParSexe.map((item) => ({
          sexe: item.sexe,
          total: item._count._all,
        })),
      },

      consultations: {
        total: totalConsultations,
        parDate: consultations.map((item) => ({
          dateConsultation: item.dateConsultation,
        })),
      },

      casSanitaires: {
        total: totalCasSanitaires,
        parStatut: casParStatut.map((item) => ({
          statut: item.statut,
          total: item._count._all,
        })),
      },

      constantes: {
        total: totalConstantes,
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

    console.error("Erreur rapports infirmière :", error);

    return NextResponse.json(
      { message: "Impossible de charger vos rapports." },
      { status: 500 }
    );
  }
}