
import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export const runtime = "nodejs";

// Vérifier la signature et la validité de la session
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
      donnees.role !== "STAGIAIRE" ||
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

// Vérifier que l'utilisateur connecté est un stagiaire actif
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
    utilisateur.role !== "STAGIAIRE" ||
    utilisateur.email !== session.email
  ) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { message: "Accès réservé aux stagiaires actifs." },
        { status: 403 }
      ),
    };
  }

  return { ok: true as const };
}

// GET : consulter et rechercher les bénéficiaires actifs
export async function GET(request: NextRequest) {
  try {
    const verification = await verifierAcces(request);

    if (!verification.ok) {
      return verification.response;
    }

    const recherche =
      request.nextUrl.searchParams.get("recherche")?.trim() ?? "";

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
      orderBy: {
        createdAt: "desc",
      },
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
    console.error(
      "Erreur de lecture des bénéficiaires pour le stagiaire :",
      error
    );

    return NextResponse.json(
      { message: "Impossible de charger les bénéficiaires." },
      { status: 500 }
    );
  }
}