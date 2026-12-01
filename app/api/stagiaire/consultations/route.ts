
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
      donnees.role !== "STAGIAIRE" ||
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

async function verifierAcces(request: NextRequest) {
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
        { message: "Connexion stagiaire requise." },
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
    utilisateur.role !== "STAGIAIRE"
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

function preparerDonnees(body: any) {
  const beneficiaireId = Number(body.beneficiaireId);

  const motif =
    typeof body.motif === "string" ? body.motif.trim() : "";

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
    return {
      erreur: "Veuillez sélectionner un bénéficiaire et saisir le motif.",
    };
  }

  if (
    motif.length > 5000 ||
    diagnostic.length > 5000 ||
    observations.length > 5000 ||
    recommandations.length > 5000
  ) {
    return {
      erreur: "Un champ dépasse la longueur autorisée.",
    };
  }

  let dateConsultation = new Date();

  if (dateTexte) {
    dateConsultation = new Date(dateTexte);

    if (Number.isNaN(dateConsultation.getTime())) {
      return { erreur: "La date de consultation est invalide." };
    }

    if (dateConsultation > new Date()) {
      return {
        erreur: "La date de consultation ne peut pas être dans le futur.",
      };
    }
  }

  return {
    donnees: {
      beneficiaireId,
      dateConsultation,
      motif,
      diagnostic: diagnostic || null,
      observations: observations || null,
      recommandations: recommandations || null,
    },
  };
}

async function verifierBeneficiaire(beneficiaireId: number) {
  return prisma.beneficiaire.findFirst({
    where: {
      id: beneficiaireId,
      statut: "ACTIF",
    },
    select: { id: true },
  });
}

const selectionConsultation = {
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
} as const;

// ==========================================
// GET : consulter et rechercher les consultations
// ==========================================

export async function GET(request: NextRequest) {
  try {
    const verification = await verifierAcces(request);

    if ("erreur" in verification) {
      return verification.erreur;
    }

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
      select: selectionConsultation,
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

// ==========================================
// POST : enregistrer une consultation
// ==========================================

export async function POST(request: NextRequest) {
  try {
    const verification = await verifierAcces(request);

    if ("erreur" in verification) {
      return verification.erreur;
    }

    const body = await request.json();
    const resultat = preparerDonnees(body);

    if ("erreur" in resultat) {
      return NextResponse.json(
        { message: resultat.erreur },
        { status: 400 }
      );
    }

    const beneficiaire = await verifierBeneficiaire(
      resultat.donnees.beneficiaireId
    );

    if (!beneficiaire) {
      return NextResponse.json(
        { message: "Bénéficiaire introuvable ou inactif." },
        { status: 404 }
      );
    }

  const consultation = await prisma.consultation.create({
  data: {
    ...resultat.donnees,
    createurId: verification.utilisateur.id,
  },
  select: selectionConsultation,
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

// ==========================================
// PUT : modifier une consultation
// ==========================================

export async function PUT(request: NextRequest) {
  try {
    const verification = await verifierAcces(request);

    if ("erreur" in verification) {
      return verification.erreur;
    }

    const body = await request.json();
    const id = Number(body.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return NextResponse.json(
        { message: "Identifiant de consultation invalide." },
        { status: 400 }
      );
    }

    const resultat = preparerDonnees(body);

    if ("erreur" in resultat) {
      return NextResponse.json(
        { message: resultat.erreur },
        { status: 400 }
      );
    }

 const consultationExistante =
  await prisma.consultation.findUnique({
    where: { id },
    select: {
      id: true,
      createurId: true,
    },
  });

if (!consultationExistante) {
  return NextResponse.json(
    { message: "Consultation introuvable." },
    { status: 404 }
  );
}

if (
  consultationExistante.createurId !== verification.utilisateur.id
) {
  return NextResponse.json(
    {
      message:
        "Vous ne pouvez modifier que les consultations que vous avez créées.",
    },
    { status: 403 }
  );
}
const beneficiaire = await verifierBeneficiaire(
  resultat.donnees.beneficiaireId
);

if (!beneficiaire) {
  return NextResponse.json(
    { message: "Bénéficiaire introuvable ou inactif." },
    { status: 404 }
  );
}
    const consultation = await prisma.consultation.update({
      where: { id },
      data: resultat.donnees,
      select: selectionConsultation,
    });

    return NextResponse.json({
      message: "Consultation modifiée avec succès.",
      consultation,
    });
  } catch (error) {
    console.error("Erreur de modification de la consultation :", error);

    return NextResponse.json(
      { message: "Impossible de modifier la consultation." },
      { status: 500 }
    );
  }
}