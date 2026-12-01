
import {
  createHmac,
  timingSafeEqual,
  randomUUID,
} from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export const runtime = "nodejs";

// Vérification de la session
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
      !["ADMIN", "INFIRMIER"].includes(donnees.role) ||
      typeof donnees.expiresAt !== "number" ||
      donnees.expiresAt <= Date.now()
    ) {
      return null;
    }

    return { id: donnees.id, email: donnees.email };
  } catch {
    return null;
  }
}

// ADMIN et INFIRMIER peuvent gérer les bénéficiaires
async function verifierAcces(request: NextRequest) {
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
    !["ADMIN", "INFIRMIER"].includes(utilisateur.role) ||
    utilisateur.email !== session.email
  ) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { message: "Accès réservé à un administrateur ou une infirmière active." },
        { status: 403 }
      ),
    };
  }

 return { ok: true as const, utilisateur };
}

// Vérification de la date de naissance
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

// GET : afficher les bénéficiaires
export async function GET(request: NextRequest) {
  try {
    const verification = await verifierAcces(request);
    if (!verification.ok) return verification.response;

    const recherche = request.nextUrl.searchParams.get("recherche")?.trim();

    const beneficiaires = await prisma.beneficiaire.findMany({
     where: {
  statut: "ACTIF",
  ...(recherche
    ? {
        OR: [
          { numeroDossier: { contains: recherche } },
          { nom: { contains: recherche } },
          { prenom: { contains: recherche } },
          { classe: { contains: recherche } },
          { telephoneParent: { contains: recherche } },
        ],
      }
    : {}),
},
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

// POST : créer un bénéficiaire
export async function POST(request: NextRequest) {
  try {
    const verification = await verifierAcces(request);
    if (!verification.ok) return verification.response;

    const body = await request.json();

    const nom = typeof body.nom === "string" ? body.nom.trim() : "";
    const prenom = typeof body.prenom === "string" ? body.prenom.trim() : "";
    const classe = typeof body.classe === "string" ? body.classe.trim() : "";
    const sexe = body.sexe;
    const telephoneParent =
      typeof body.telephoneParent === "string"
        ? body.telephoneParent.trim()
        : "";

  const dateTexte =
  typeof body.dateNaissance === "string"
    ? body.dateNaissance.trim()
    : "";


    if (!nom || !prenom || !classe || !sexe || !telephoneParent) {
      return NextResponse.json(
        { message: "Veuillez remplir tous les champs obligatoires." },
        { status: 400 }
      );
    }

    if (
      nom.length > 100 ||
      prenom.length > 100 ||
      classe.length > 50 ||
      telephoneParent.length > 30
    ) {
      return NextResponse.json(
        { message: "Un ou plusieurs champs dépassent la longueur autorisée." },
        { status: 400 }
      );
    }

    if (!["MASCULIN", "FEMININ", "AUTRE"].includes(sexe)) {
      return NextResponse.json(
        { message: "Le sexe sélectionné est invalide." },
        { status: 400 }
      );
    }

    const dateNaissance = convertirDateNaissance(dateTexte);

    // Génération automatique d'un numéro de dossier unique
    const numeroDossier =
      `AFK-${Date.now()}-${randomUUID().slice(0, 8).toUpperCase()}`;

    const beneficiaire = await prisma.beneficiaire.create({
      data: {
        numeroDossier,
        nom,
        prenom,
        classe,
        sexe: sexe as "MASCULIN" | "FEMININ" | "AUTRE",
        dateNaissance,
        telephoneParent,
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
    if (error instanceof Error && error.message.includes("date de naissance")) {
      return NextResponse.json({ message: error.message }, { status: 400 });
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
    const verification = await verifierAcces(request);
    if (!verification.ok) return verification.response;

    const body = await request.json();
    const id = Number(body.id);

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { message: "Identifiant du bénéficiaire invalide." },
        { status: 400 }
      );
    }

    const nom = typeof body.nom === "string" ? body.nom.trim() : "";
    const prenom = typeof body.prenom === "string" ? body.prenom.trim() : "";
    const classe = typeof body.classe === "string" ? body.classe.trim() : "";
    const sexe = body.sexe;
    const telephoneParent =
      typeof body.telephoneParent === "string"
        ? body.telephoneParent.trim()
        : "";

    const dateTexte =
      typeof body.dateNaissance === "string"
        ? body.dateNaissance.trim()
        : "";
        const dateNaissance = convertirDateNaissance(dateTexte);

    if (!nom || !prenom || !classe || !sexe || !telephoneParent) {
      return NextResponse.json(
        { message: "Veuillez remplir tous les champs obligatoires." },
        { status: 400 }
      );
    }

    if (
      nom.length > 100 ||
      prenom.length > 100 ||
      classe.length > 50 ||
      telephoneParent.length > 30
    ) {
      return NextResponse.json(
        { message: "Un ou plusieurs champs dépassent la longueur autorisée." },
        { status: 400 }
      );
    }



    const beneficiaire = await prisma.beneficiaire.update({
      where: { id },
      data: {
        nom,
        prenom,
        classe,
        sexe: sexe as "MASCULIN" | "FEMININ" | "AUTRE",
        dateNaissance,
        telephoneParent,
      },
    });

    return NextResponse.json({
      message: "Bénéficiaire modifié avec succès.",
      beneficiaire,
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes("date de naissance")) {
      return NextResponse.json({ message: error.message }, { status: 400 });
    }

    console.error("Erreur de modification du bénéficiaire :", error);

    return NextResponse.json(
      { message: "Impossible de modifier ce bénéficiaire." },
      { status: 500 }
    );
  }
}

// PATCH : archiver un bénéficiaire sans effacer son dossier médical
export async function PATCH(request: NextRequest) {
  try {
    const verification = await verifierAcces(request);
    if (!verification.ok) return verification.response;

    const body = await request.json();
    const id = Number(body.id);

    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { message: "Identifiant du bénéficiaire invalide." },
        { status: 400 }
      );
    }

    const beneficiaire = await prisma.beneficiaire.update({
      where: { id },
      data: { statut: "INACTIF" },
    });

    return NextResponse.json({
      message: "Bénéficiaire archivé avec succès.",
      beneficiaire,
    });
  } catch (error) {
    console.error("Erreur d'archivage du bénéficiaire :", error);

    return NextResponse.json(
      { message: "Impossible d'archiver ce bénéficiaire." },
      { status: 500 }
    );
  }
}