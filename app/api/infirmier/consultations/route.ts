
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

    const rolesAutorises = ["ADMIN", "INFIRMIER", "STAGIAIRE"];

    if (
      typeof donnees.id !== "number" ||
      typeof donnees.email !== "string" ||
      !rolesAutorises.includes(donnees.role) ||
      typeof donnees.expiresAt !== "number" ||
      donnees.expiresAt <= Date.now()
    ) {
      return null;
    }

    return {
      id: donnees.id,
      email: donnees.email,
      role: donnees.role,
    };
  } catch {
    return null;
  }
}

async function verifierAcces(
  request: NextRequest,
  rolesAutorises: string[]
) {
  const secret = process.env.AUTH_SECRET;

  if (!secret || secret.length < 32) {
    return {
      erreur: NextResponse.json(
        { message: "La configuration de sécurité est incorrecte." },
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
        { message: "Connexion requise." },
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
    utilisateur.role !== session.role ||
    !rolesAutorises.includes(utilisateur.role)
  ) {
    return {
      erreur: NextResponse.json(
        { message: "Vous n'avez pas l'autorisation d'accéder à cette opération." },
        { status: 403 }
      ),
    };
  }

  return { utilisateur };
}

export async function GET(request: NextRequest) {
  try {
    // ADMIN, INFIRMIER et STAGIAIRE peuvent consulter.
    const verification = await verifierAcces(request, [
      "ADMIN",
      "INFIRMIER",
      "STAGIAIRE",
    ]);

    if (verification.erreur) return verification.erreur;

    const recherche = (
      request.nextUrl.searchParams.get("recherche") ?? ""
    ).trim();

    const consultations = await prisma.consultation.findMany({
      where: recherche
        ? {
            OR: [
              { motif: { contains: recherche } },
              { diagnostic: { contains: recherche } },
              { observations: { contains: recherche } },
              { recommandations: { contains: recherche } },
              {
                beneficiaire: {
                  is: {
                    OR: [
                      { nom: { contains: recherche } },
                      { prenom: { contains: recherche } },
                      { numeroDossier: { contains: recherche } },
                    ],
                  },
                },
              },
            ],
          }
        : undefined,
      orderBy: { dateConsultation: "desc" },
      select: {
        id: true,
        dateConsultation: true,
        motif: true,
        diagnostic: true,
        observations: true,
        recommandations: true,
        beneficiaire: {
          select: {
            id: true,
            numeroDossier: true,
            nom: true,
            prenom: true,
            classe: true,
          },
        },
      },
    });

    return NextResponse.json({ consultations });
  } catch (error) {
    console.error("Erreur de lecture des consultations :", error);

    return NextResponse.json(
      { message: "Impossible de charger les consultations." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Seuls ADMIN et INFIRMIER peuvent enregistrer.
    const verification = await verifierAcces(request, [
      "ADMIN",
      "INFIRMIER",
    ]);

    if (verification.erreur) return verification.erreur;

    const body = await request.json();

    const beneficiaireId = Number(body.beneficiaireId);
    const motif = typeof body.motif === "string" ? body.motif.trim() : "";
    const diagnostic =
      typeof body.diagnostic === "string" ? body.diagnostic.trim() : "";
    const observations =
      typeof body.observations === "string"
        ? body.observations.trim()
        : "";
    const recommandations =
      typeof body.recommandations === "string"
        ? body.recommandations.trim()
        : "";
    const dateTexte =
      typeof body.dateConsultation === "string"
        ? body.dateConsultation.trim()
        : "";

    if (
      !Number.isSafeInteger(beneficiaireId) ||
      beneficiaireId <= 0 ||
      !motif
    ) {
      return NextResponse.json(
        {
          message: "Veuillez sélectionner un bénéficiaire et saisir le motif.",
        },
        { status: 400 }
      );
    }

    if (
      motif.length > 5000 ||
      diagnostic.length > 5000 ||
      observations.length > 5000 ||
      recommandations.length > 5000
    ) {
      return NextResponse.json(
        { message: "Un champ dépasse la longueur autorisée." },
        { status: 400 }
      );
    }

    let dateConsultation = new Date();

    if (dateTexte) {
      dateConsultation = new Date(dateTexte);

      if (Number.isNaN(dateConsultation.getTime())) {
        return NextResponse.json(
          { message: "La date de consultation est invalide." },
          { status: 400 }
        );
      }

      if (dateConsultation > new Date()) {
        return NextResponse.json(
          {
            message: "La date de consultation ne peut pas être dans le futur.",
          },
          { status: 400 }
        );
      }
    }

    const beneficiaire = await prisma.beneficiaire.findUnique({
      where: { id: beneficiaireId },
      select: { id: true, statut: true },
    });

    if (!beneficiaire || beneficiaire.statut !== "ACTIF") {
      return NextResponse.json(
        { message: "Bénéficiaire introuvable ou inactif." },
        { status: 404 }
      );
    }

    const consultation = await prisma.consultation.create({
      data: {
        beneficiaireId,
        dateConsultation,
        motif,
        diagnostic: diagnostic || null,
        observations: observations || null,
        recommandations: recommandations || null,
                createurId: verification.utilisateur.id,
      },
      select: {
        id: true,
        dateConsultation: true,
        motif: true,
        diagnostic: true,
        observations: true,
        recommandations: true,
        beneficiaire: {
          select: {
            id: true,
            numeroDossier: true,
            nom: true,
            prenom: true,
            classe: true,
          },
        },
      },
    });

    return NextResponse.json(
      {
        message: "Consultation enregistrée avec succès.",
        consultation,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erreur d'enregistrement de la consultation :", error);

    return NextResponse.json(
      { message: "Impossible d'enregistrer la consultation." },
      { status: 500 }
    );
  }
}