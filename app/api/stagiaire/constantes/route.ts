
import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export const runtime = "nodejs";

// Vérifier la session du stagiaire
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

  return { ok: true as const, utilisateur };
}

// Convertir une valeur numérique facultative
function nombreOptionnel(
  valeur: unknown
): number | null | undefined {
  if (valeur === null || valeur === undefined || valeur === "") {
    return null;
  }

  const nombre = Number(valeur);

  if (!Number.isFinite(nombre)) {
    return undefined;
  }

  return nombre;
}

// GET : consulter et rechercher les constantes
export async function GET(request: NextRequest) {
  try {
    const verification = await verifierAcces(request);

    if (!verification.ok) {
      return verification.response;
    }

    const recherche = (
      request.nextUrl.searchParams.get("recherche") ?? ""
    ).trim();

    const beneficiaireIdTexte =
      request.nextUrl.searchParams.get("beneficiaireId");

    const beneficiaireId = beneficiaireIdTexte
      ? Number(beneficiaireIdTexte)
      : undefined;

    if (
      beneficiaireId !== undefined &&
      (!Number.isSafeInteger(beneficiaireId) || beneficiaireId <= 0)
    ) {
      return NextResponse.json(
        { message: "Identifiant du bénéficiaire invalide." },
        { status: 400 }
      );
    }

    const constantes = await prisma.constante.findMany({
      where: {
        ...(beneficiaireId !== undefined ? { beneficiaireId } : {}),
        ...(recherche
          ? {
              beneficiaire: {
                is: {
                  OR: [
                    { nom: { contains: recherche } },
                    { prenom: { contains: recherche } },
                    { numeroDossier: { contains: recherche } },
                  ],
                },
              },
            }
          : {}),
      },
      orderBy: {
        dateMesure: "desc",
      },
      select: {
        id: true,
        beneficiaireId: true,
        temperature: true,
        tensionArterielle: true,
        frequenceCardiaque: true,
        frequenceRespiratoire: true,
        saturationOxygene: true,
        poids: true,
        taille: true,
        observations: true,
        dateMesure: true,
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

    return NextResponse.json({ constantes });
  } catch (error) {
    console.error(
      "Erreur de lecture des constantes pour le stagiaire :",
      error
    );

    return NextResponse.json(
      { message: "Impossible de charger les constantes." },
      { status: 500 }
    );
  }
}

// POST : enregistrer une nouvelle mesure
export async function POST(request: NextRequest) {
  try {
    const verification = await verifierAcces(request);

    if (!verification.ok) {
      return verification.response;
    }

    const body = await request.json();

    const beneficiaireId = Number(body.beneficiaireId);

    if (
      !Number.isSafeInteger(beneficiaireId) ||
      beneficiaireId <= 0
    ) {
      return NextResponse.json(
        { message: "Veuillez sélectionner un bénéficiaire." },
        { status: 400 }
      );
    }

    const temperature = nombreOptionnel(body.temperature);
    const frequenceCardiaque = nombreOptionnel(
      body.frequenceCardiaque
    );
    const frequenceRespiratoire = nombreOptionnel(
      body.frequenceRespiratoire
    );
    const saturationOxygene = nombreOptionnel(
      body.saturationOxygene
    );
    const poids = nombreOptionnel(body.poids);
    const taille = nombreOptionnel(body.taille);

    const tensionArterielle =
      typeof body.tensionArterielle === "string"
        ? body.tensionArterielle.trim()
        : "";

    const observations =
      typeof body.observations === "string"
        ? body.observations.trim()
        : "";

    const champsNumeriques = [
      temperature,
      frequenceCardiaque,
      frequenceRespiratoire,
      saturationOxygene,
      poids,
      taille,
    ];

    if (
      champsNumeriques.some((valeur) => valeur === undefined)
    ) {
      return NextResponse.json(
        { message: "Une ou plusieurs valeurs numériques sont invalides." },
        { status: 400 }
      );
    }

    if (
      champsNumeriques.every((valeur) => valeur === null) &&
      !tensionArterielle &&
      !observations
    ) {
      return NextResponse.json(
        { message: "Saisissez au moins une mesure." },
        { status: 400 }
      );
    }

    if (
      champsNumeriques.some(
        (valeur) =>
          valeur !== null &&
          valeur !== undefined &&
          valeur < 0
      )
    ) {
      return NextResponse.json(
        { message: "Les mesures ne peuvent pas être négatives." },
        { status: 400 }
      );
    }

    if (
      (frequenceCardiaque !== null &&
        frequenceCardiaque !== undefined &&
        !Number.isInteger(frequenceCardiaque)) ||
      (frequenceRespiratoire !== null &&
        frequenceRespiratoire !== undefined &&
        !Number.isInteger(frequenceRespiratoire))
    ) {
      return NextResponse.json(
        { message: "Les fréquences doivent être des nombres entiers." },
        { status: 400 }
      );
    }

    if (
      saturationOxygene !== null &&
      saturationOxygene !== undefined &&
      saturationOxygene > 100
    ) {
      return NextResponse.json(
        {
          message:
            "La saturation en oxygène doit être comprise entre 0 et 100 %.",
        },
        { status: 400 }
      );
    }

    if (
      tensionArterielle.length > 20 ||
      observations.length > 5000
    ) {
      return NextResponse.json(
        { message: "Un champ dépasse la longueur autorisée." },
        { status: 400 }
      );
    }

    let dateMesure = new Date();

    if (
      typeof body.dateMesure === "string" &&
      body.dateMesure.trim()
    ) {
      dateMesure = new Date(body.dateMesure);

      if (
        Number.isNaN(dateMesure.getTime()) ||
        dateMesure > new Date()
      ) {
        return NextResponse.json(
          {
            message:
              "La date de mesure est invalide ou dans le futur.",
          },
          { status: 400 }
        );
      }
    }

    const beneficiaire = await prisma.beneficiaire.findUnique({
      where: { id: beneficiaireId },
      select: {
        id: true,
        statut: true,
      },
    });

    if (!beneficiaire || beneficiaire.statut !== "ACTIF") {
      return NextResponse.json(
        { message: "Bénéficiaire introuvable ou inactif." },
        { status: 404 }
      );
    }

    const constante = await prisma.constante.create({
      data: {
        beneficiaireId,
        temperature,
        tensionArterielle: tensionArterielle || null,
        frequenceCardiaque,
        frequenceRespiratoire,
        saturationOxygene,
        poids,
        taille,
               observations: observations || null,
        dateMesure,
        createurId: verification.utilisateur.id,
      },
      select: {
        id: true,
        beneficiaireId: true,
        temperature: true,
        tensionArterielle: true,
        frequenceCardiaque: true,
        frequenceRespiratoire: true,
        saturationOxygene: true,
        poids: true,
        taille: true,
        observations: true,
        dateMesure: true,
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
        message: "Les constantes ont été enregistrées avec succès.",
        constante,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(
      "Erreur d'enregistrement des constantes pour le stagiaire :",
      error
    );

    return NextResponse.json(
      { message: "Impossible d'enregistrer les constantes." },
      { status: 500 }
    );
  }
}