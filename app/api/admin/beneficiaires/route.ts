
import {
  createHmac,
  timingSafeEqual,
} from "node:crypto";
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
      donnees.role !== "ADMIN" ||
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

async function verifierAdministrateur(request: NextRequest) {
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
        { message: "Connexion administrateur requise." },
        { status: 401 }
      ),
    };
  }

  const admin = await prisma.utilisateur.findUnique({
    where: { id: session.id },
    select: {
      id: true,
      email: true,
      role: true,
      actif: true,
    },
  });

  if (
    !admin ||
    !admin.actif ||
    admin.role !== "ADMIN" ||
    admin.email !== session.email
  ) {
    return {
      erreur: NextResponse.json(
        { message: "Accès réservé à un administrateur actif." },
        { status: 403 }
      ),
    };
  }

  return { admin };
}

export async function GET(request: NextRequest) {
  try {
    const verification = await verifierAdministrateur(request);

    if (verification.erreur) {
      return verification.erreur;
    }

    const beneficiaires = await prisma.beneficiaire.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        numeroDossier: true,
        nom: true,
        prenom: true,
        sexe: true,
        dateNaissance: true,
        telephone: true,
        adresse: true,
        personneAContacter: true,
        telephoneUrgence: true,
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

export async function POST(request: NextRequest) {
  try {
    const verification = await verifierAdministrateur(request);

    if (verification.erreur) {
      return verification.erreur;
    }

    const body = await request.json();

    const numeroDossier =
      typeof body.numeroDossier === "string"
        ? body.numeroDossier.trim()
        : "";
    const nom = typeof body.nom === "string" ? body.nom.trim() : "";
    const prenom =
      typeof body.prenom === "string" ? body.prenom.trim() : "";
    const sexe = body.sexe;

    const telephone =
      typeof body.telephone === "string" ? body.telephone.trim() : "";
    const adresse =
      typeof body.adresse === "string" ? body.adresse.trim() : "";
    const personneAContacter =
      typeof body.personneAContacter === "string"
        ? body.personneAContacter.trim()
        : "";
    const telephoneUrgence =
      typeof body.telephoneUrgence === "string"
        ? body.telephoneUrgence.trim()
        : "";

    const dateTexte =
      typeof body.dateNaissance === "string"
        ? body.dateNaissance.trim()
        : "";

    const statut = body.statut || "ACTIF";

    if (!numeroDossier || !nom || !prenom || !sexe) {
      return NextResponse.json(
        {
          message:
            "Le numéro de dossier, le nom, le prénom et le sexe sont obligatoires.",
        },
        { status: 400 }
      );
    }

    if (
      numeroDossier.length > 50 ||
      nom.length > 100 ||
      prenom.length > 100 ||
      telephone.length > 30 ||
      adresse.length > 255 ||
      personneAContacter.length > 150 ||
      telephoneUrgence.length > 30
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

    if (!["ACTIF", "INACTIF"].includes(statut)) {
      return NextResponse.json(
        { message: "Le statut sélectionné est invalide." },
        { status: 400 }
      );
    }

    let dateNaissance: Date | null = null;

    if (dateTexte) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateTexte)) {
        return NextResponse.json(
          { message: "La date de naissance est invalide." },
          { status: 400 }
        );
      }

      dateNaissance = new Date(`${dateTexte}T00:00:00.000Z`);

      if (
        Number.isNaN(dateNaissance.getTime()) ||
        dateNaissance.toISOString().slice(0, 10) !== dateTexte ||
        dateNaissance > new Date()
      ) {
        return NextResponse.json(
          { message: "Veuillez saisir une date de naissance valide." },
          { status: 400 }
        );
      }
    }

    const beneficiaire = await prisma.beneficiaire.create({
      data: {
        numeroDossier,
        nom,
        prenom,
        sexe: sexe as "MASCULIN" | "FEMININ" | "AUTRE",
        dateNaissance,
        telephone: telephone || null,
        adresse: adresse || null,
        personneAContacter: personneAContacter || null,
        telephoneUrgence: telephoneUrgence || null,
        statut: statut as "ACTIF" | "INACTIF",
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
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { message: "Ce numéro de dossier existe déjà." },
        { status: 409 }
      );
    }

    console.error("Erreur de création du bénéficiaire :", error);

    return NextResponse.json(
      { message: "Impossible d'enregistrer ce bénéficiaire." },
      { status: 500 }
    );
  }
}
