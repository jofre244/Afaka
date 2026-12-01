
import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export const runtime = "nodejs";

const STATUTS = ["PLANIFIE", "EFFECTUE", "ANNULE"] as const;

type StatutRendezVous = (typeof STATUTS)[number];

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
        { message: "Vous n'avez pas l'autorisation d'effectuer cette opération." },
        { status: 403 }
      ),
    };
  }

  return { utilisateur };
}

function dateValide(valeur: unknown): Date | null {
  if (typeof valeur !== "string" || !valeur.trim()) {
    return null;
  }

  const date = new Date(valeur);

  return Number.isNaN(date.getTime()) ? null : date;
}

function statutValide(valeur: unknown): valeur is StatutRendezVous {
  return (
    typeof valeur === "string" &&
    STATUTS.includes(valeur as StatutRendezVous)
  );
}

// GET : afficher et rechercher les rendez-vous
export async function GET(request: NextRequest) {
  try {
    const verification = await verifierAcces(request, [
      "ADMIN",
      "INFIRMIER",
      "STAGIAIRE",
    ]);

    if (verification.erreur) return verification.erreur;

    const recherche = (
      request.nextUrl.searchParams.get("recherche") ?? ""
    ).trim();

    const rendezVous = await prisma.rendezVous.findMany({
      where: recherche
        ? {
            OR: [
              { motif: { contains: recherche } },
              { observations: { contains: recherche } },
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
      orderBy: { dateHeure: "asc" },
      select: {
        id: true,
        beneficiaireId: true,
        dateHeure: true,
        motif: true,
        statut: true,
        observations: true,
        createdAt: true,
        updatedAt: true,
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

    return NextResponse.json({ rendezVous });
  } catch (error) {
    console.error("Erreur de lecture des rendez-vous :", error);

    return NextResponse.json(
      { message: "Impossible de charger les rendez-vous." },
      { status: 500 }
    );
  }
}

// POST : créer un rendez-vous
export async function POST(request: NextRequest) {
  try {
    const verification = await verifierAcces(request, [
      "ADMIN",
      "INFIRMIER",
    ]);

    if (verification.erreur) return verification.erreur;

    const body = await request.json();

    const beneficiaireId = Number(body.beneficiaireId);
    const motif =
      typeof body.motif === "string" ? body.motif.trim() : "";
    const observations =
      typeof body.observations === "string"
        ? body.observations.trim()
        : "";
    const dateHeure = dateValide(body.dateHeure);

    if (
      !Number.isSafeInteger(beneficiaireId) ||
      beneficiaireId <= 0 ||
      !motif ||
      !dateHeure
    ) {
      return NextResponse.json(
        {
          message:
            "Veuillez sélectionner un bénéficiaire, saisir le motif et une date valide.",
        },
        { status: 400 }
      );
    }

    if (motif.length > 5000 || observations.length > 5000) {
      return NextResponse.json(
        { message: "Un champ dépasse la longueur autorisée." },
        { status: 400 }
      );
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

   const rendezVous = await prisma.rendezVous.create({
  data: {
    beneficiaireId,
    dateHeure,
    motif,
    observations: observations || null,
    statut: "PLANIFIE",
    createurId: verification.utilisateur.id,
  },
      select: {
        id: true,
        beneficiaireId: true,
        dateHeure: true,
        motif: true,
        statut: true,
        observations: true,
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
        message: "Rendez-vous enregistré avec succès.",
        rendezVous,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erreur d'enregistrement du rendez-vous :", error);

    return NextResponse.json(
      { message: "Impossible d'enregistrer le rendez-vous." },
      { status: 500 }
    );
  }
}

// PUT : modifier un rendez-vous
export async function PUT(request: NextRequest) {
  try {
    const verification = await verifierAcces(request, [
      "ADMIN",
      "INFIRMIER",
    ]);

    if (verification.erreur) return verification.erreur;

    const body = await request.json();

    const id = Number(body.id);
    const beneficiaireId = Number(body.beneficiaireId);
    const motif =
      typeof body.motif === "string" ? body.motif.trim() : "";
    const observations =
      typeof body.observations === "string"
        ? body.observations.trim()
        : "";
    const dateHeure = dateValide(body.dateHeure);

    if (
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      !Number.isSafeInteger(beneficiaireId) ||
      beneficiaireId <= 0 ||
      !motif ||
      !dateHeure
    ) {
      return NextResponse.json(
        { message: "Les informations du rendez-vous sont invalides." },
        { status: 400 }
      );
    }

    if (motif.length > 5000 || observations.length > 5000) {
      return NextResponse.json(
        { message: "Un champ dépasse la longueur autorisée." },
        { status: 400 }
      );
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

    const existant = await prisma.rendezVous.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existant) {
      return NextResponse.json(
        { message: "Rendez-vous introuvable." },
        { status: 404 }
      );
    }
const rendezVousExistant = await prisma.rendezVous.findUnique({
  where: { id },
  select: { id: true },
});

if (!rendezVousExistant) {
  return NextResponse.json(
    { message: "Rendez-vous introuvable." },
    { status: 404 }
  );
}
    const rendezVous = await prisma.rendezVous.update({
      where: { id },
      data: {
        beneficiaireId,
        dateHeure,
        motif,
        observations: observations || null,
      },
      select: {
        id: true,
        beneficiaireId: true,
        dateHeure: true,
        motif: true,
        statut: true,
        observations: true,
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

    return NextResponse.json({
      message: "Rendez-vous modifié avec succès.",
      rendezVous,
    });
  } catch (error) {
    console.error("Erreur de modification du rendez-vous :", error);

    return NextResponse.json(
      { message: "Impossible de modifier le rendez-vous." },
      { status: 500 }
    );
  }
}

// PATCH : modifier le statut d'un rendez-vous
export async function PATCH(request: NextRequest) {
  try {
    const verification = await verifierAcces(request, [
      "ADMIN",
      "INFIRMIER",
    ]);

    if (verification.erreur) return verification.erreur;

    const body = await request.json();

    const id = Number(body.id);
    const statut = body.statut;

    if (
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      !statutValide(statut)
    ) {
      return NextResponse.json(
        { message: "Le rendez-vous ou son statut est invalide." },
        { status: 400 }
      );
    }

    const rendezVous = await prisma.rendezVous.update({
      where: { id },
      data: { statut },
      select: {
        id: true,
        dateHeure: true,
        motif: true,
        statut: true,
        observations: true,
      },
    });

    return NextResponse.json({
      message: "Statut du rendez-vous modifié avec succès.",
      rendezVous,
    });
  } catch (error) {
    console.error("Erreur de modification du statut :", error);

    return NextResponse.json(
      { message: "Impossible de modifier le statut du rendez-vous." },
      { status: 500 }
    );
  }
}