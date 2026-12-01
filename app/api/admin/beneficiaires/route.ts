
import {
  createHmac,
  timingSafeEqual,
  randomUUID,
} from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export const runtime = "nodejs";

// Vérifier la session de l'administrateur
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

// Vérifier que l'utilisateur est un administrateur actif
async function verifierAdministrateur(request: NextRequest) {
  const secret = process.env.AUTH_SECRET;

  if (!secret || secret.length < 32) {
    return {
      ok: false as const,
      response: NextResponse.json(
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

  return {
  ok: true as const,
  utilisateur,
};
}

// Vérifier et convertir la date de naissance
function convertirDateNaissance(dateTexte: string): Date | null {
  if (!dateTexte) return null;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateTexte)) {
    throw new Error("La date de naissance est invalide.");
  }

  const date = new Date(`${dateTexte}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== dateTexte ||
    date > new Date()
  ) {
    throw new Error("Veuillez saisir une date de naissance valide.");
  }

  return date;
}

// Vérifier les champs communs à la création et à la modification
function lireFormulaire(body: any) {
  const nom = typeof body.nom === "string" ? body.nom.trim() : "";
  const prenom = typeof body.prenom === "string" ? body.prenom.trim() : "";
  const classe = typeof body.classe === "string" ? body.classe.trim() : "";
  const telephoneParent =
    typeof body.telephoneParent === "string"
      ? body.telephoneParent.trim()
      : "";

  const sexe = body.sexe;

  const dateTexte =
    typeof body.dateNaissance === "string"
      ? body.dateNaissance.trim()
      : "";

  if (!nom || !prenom || !classe || !sexe || !telephoneParent) {
    throw new Error("Veuillez remplir tous les champs obligatoires.");
  }

  if (
    nom.length > 100 ||
    prenom.length > 100 ||
    classe.length > 50 ||
    telephoneParent.length > 30
  ) {
    throw new Error(
      "Un ou plusieurs champs dépassent la longueur autorisée."
    );
  }

  if (
    typeof sexe !== "string" ||
    !["MASCULIN", "FEMININ", "AUTRE"].includes(sexe)
  ) {
    throw new Error("Le sexe sélectionné est invalide.");
  }

  return {
    nom,
    prenom,
    classe,
    sexe: sexe as "MASCULIN" | "FEMININ" | "AUTRE",
    telephoneParent,
    dateNaissance: convertirDateNaissance(dateTexte),
  };
}

// GET : afficher les bénéficiaires actifs et archivés
export async function GET(request: NextRequest) {
  try {
    const verification = await verifierAdministrateur(request);
    if (!verification.ok) return verification.response;

    const recherche =
      request.nextUrl.searchParams.get("recherche")?.trim();

    const beneficiaires = await prisma.beneficiaire.findMany({
      where: recherche
        ? {
            OR: [
              { numeroDossier: { contains: recherche } },
              { nom: { contains: recherche } },
              { prenom: { contains: recherche } },
              { classe: { contains: recherche } },
              { telephoneParent: { contains: recherche } },
            ],
          }
        : {},
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        numeroDossier: true,
        nom: true,
        prenom: true,
        classe: true,
        sexe: true,
        dateNaissance: true,
        telephoneParent: true,
        statut: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ beneficiaires });
  } catch (error) {
    console.error("Erreur de lecture des bénéficiaires :", error);

    return NextResponse.json(
      { message: "Impossible de charger les bénéficiaires." },
      { status: 500 }
    );
  }
}

// POST : créer un bénéficiaire avec un numéro de dossier automatique
export async function POST(request: NextRequest) {
  try {
    const verification = await verifierAdministrateur(request);
    if (!verification.ok) return verification.response;

    const body = await request.json();
    const formulaire = lireFormulaire(body);

    const numeroDossier =
      `AFK-${Date.now()}-${randomUUID().slice(0, 8).toUpperCase()}`;

   const beneficiaire = await prisma.beneficiaire.create({
  data: {
    numeroDossier,
    ...formulaire,
    statut: "ACTIF",
    createurId: verification.utilisateur.id,
  },
});

    return NextResponse.json(
      {
        message: "Bénéficiaire enregistré avec succès.",
        beneficiaire,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof Error) {
      const erreursValidation = [
        "Veuillez remplir",
        "dépassent la longueur",
        "sexe sélectionné",
        "date de naissance",
      ];

      if (erreursValidation.some((message) => error.message.includes(message))) {
        return NextResponse.json(
          { message: error.message },
          { status: 400 }
        );
      }
    }

    console.error("Erreur de création du bénéficiaire :", error);

    return NextResponse.json(
      { message: "Impossible d'enregistrer ce bénéficiaire." },
      { status: 500 }
    );
  }
}

// PUT : modifier les informations d'un bénéficiaire
export async function PUT(request: NextRequest) {
  try {
    const verification = await verifierAdministrateur(request);
    if (!verification.ok) return verification.response;

    const body = await request.json();
    const id = Number(body.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return NextResponse.json(
        { message: "Identifiant du bénéficiaire invalide." },
        { status: 400 }
      );
    }

    const formulaire = lireFormulaire(body);

    const beneficiaire = await prisma.beneficiaire.update({
      where: { id },
      data: formulaire,
    });

    return NextResponse.json({
      message: "Bénéficiaire modifié avec succès.",
      beneficiaire,
    });
  } catch (error) {
    if (error instanceof Error) {
      const erreursValidation = [
        "Veuillez remplir",
        "dépassent la longueur",
        "sexe sélectionné",
        "date de naissance",
      ];

      if (erreursValidation.some((message) => error.message.includes(message))) {
        return NextResponse.json(
          { message: error.message },
          { status: 400 }
        );
      }
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2025"
    ) {
      return NextResponse.json(
        { message: "Ce bénéficiaire n'existe pas." },
        { status: 404 }
      );
    }

    console.error("Erreur de modification du bénéficiaire :", error);

    return NextResponse.json(
      { message: "Impossible de modifier ce bénéficiaire." },
      { status: 500 }
    );
  }
}

// PATCH : archiver ou réactiver un bénéficiaire
export async function PATCH(request: NextRequest) {
  try {
    const verification = await verifierAdministrateur(request);
    if (!verification.ok) return verification.response;

    const body = await request.json();
    const id = Number(body.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return NextResponse.json(
        { message: "Identifiant du bénéficiaire invalide." },
        { status: 400 }
      );
    }

    // Si l'action est REACTIVER, remettre le bénéficiaire en ACTIF.
    // Sinon, conserver le comportement actuel : archivage.
    const nouveauStatut =
      body.action === "REACTIVER" ? "ACTIF" : "INACTIF";

    const beneficiaire = await prisma.beneficiaire.update({
      where: { id },
      data: { statut: nouveauStatut },
    });

    return NextResponse.json({
      message:
        nouveauStatut === "ACTIF"
          ? "Bénéficiaire réactivé avec succès."
          : "Bénéficiaire archivé avec succès.",
      beneficiaire,
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2025"
    ) {
      return NextResponse.json(
        { message: "Ce bénéficiaire n'existe pas." },
        { status: 404 }
      );
    }

    console.error(
      "Erreur de changement du statut du bénéficiaire :",
      error
    );

    return NextResponse.json(
      { message: "Impossible de modifier le statut du bénéficiaire." },
      { status: 500 }
    );
  }
}