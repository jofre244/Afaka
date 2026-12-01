
import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export const runtime = "nodejs";

// --------------------------------------------------
// VÉRIFICATION DE LA SESSION
// --------------------------------------------------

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

// --------------------------------------------------
// VÉRIFICATION DES DROITS D'ACCÈS
// --------------------------------------------------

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
        {
          message:
            "Vous n'avez pas l'autorisation d'accéder à cette opération.",
        },
        { status: 403 }
      ),
    };
  }

  return { utilisateur };
}

// --------------------------------------------------
// VALIDATION DES DONNÉES D'UN TRAITEMENT
// --------------------------------------------------

function validerDonnees(body: any) {
  const beneficiaireId = Number(body.beneficiaireId);

  const nom =
    typeof body.nom === "string" ? body.nom.trim() : "";

  const dosage =
    typeof body.dosage === "string" ? body.dosage.trim() : "";

  const frequence =
    typeof body.frequence === "string" ? body.frequence.trim() : "";

  const instructions =
    typeof body.instructions === "string"
      ? body.instructions.trim()
      : "";

  const dateDebutTexte =
    typeof body.dateDebut === "string"
      ? body.dateDebut.trim()
      : "";

  const dateFinTexte =
    typeof body.dateFin === "string"
      ? body.dateFin.trim()
      : "";

  const prixTexte =
    body.prixTotal === undefined || body.prixTotal === null
      ? "0"
      : String(body.prixTotal).trim();

  if (
    !Number.isSafeInteger(beneficiaireId) ||
    beneficiaireId <= 0 ||
    !nom ||
    !dateDebutTexte
  ) {
    return {
      erreur: "Veuillez sélectionner un bénéficiaire, saisir le médicament et la date de début.",
    };
  }

  if (
    nom.length > 150 ||
    dosage.length > 100 ||
    frequence.length > 100 ||
    instructions.length > 65000
  ) {
    return {
      erreur: "Un des champs dépasse la longueur autorisée.",
    };
  }

  const dateDebut = new Date(dateDebutTexte);

  if (Number.isNaN(dateDebut.getTime())) {
    return { erreur: "La date de début est invalide." };
  }

  let dateFin: Date | null = null;

  if (dateFinTexte) {
    dateFin = new Date(dateFinTexte);

    if (Number.isNaN(dateFin.getTime())) {
      return { erreur: "La date de fin est invalide." };
    }

    if (dateFin < dateDebut) {
      return {
        erreur: "La date de fin ne peut pas être antérieure à la date de début.",
      };
    }
  }

  // Le prix est enregistré avec deux décimales maximum.
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(prixTexte)) {
    return {
      erreur: "Le prix total doit être un montant positif avec deux décimales maximum.",
    };
  }

  const prixNumerique = Number(prixTexte);

  if (
    !Number.isFinite(prixNumerique) ||
    prixNumerique < 0 ||
    prixNumerique > 99999999.99
  ) {
    return { erreur: "Le prix total indiqué est invalide." };
  }

  return {
    donnees: {
      beneficiaireId,
      nom,
      dosage: dosage || null,
      frequence: frequence || null,
      dateDebut,
      dateFin,
      instructions: instructions || null,
      prixTotal: prixNumerique.toFixed(2),
    },
  };
}

// --------------------------------------------------
// GET : AFFICHER ET RECHERCHER LES TRAITEMENTS
// ADMIN, INFIRMIER ET STAGIAIRE
// --------------------------------------------------

export async function GET(request: NextRequest) {
  try {
 const verification = await verifierAcces(request, [
  "ADMIN",
  "INFIRMIER",
  "STAGIAIRE",
]);

    if ("erreur" in verification) return verification.erreur;

    const recherche = (
      request.nextUrl.searchParams.get("recherche") ?? ""
    ).trim();

    const traitements = await prisma.traitement.findMany({
      where: recherche
        ? {
            OR: [
              { nom: { contains: recherche } },
              { dosage: { contains: recherche } },
              { frequence: { contains: recherche } },
              { instructions: { contains: recherche } },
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

      orderBy: {
        dateDebut: "desc",
      },

      select: {
        id: true,
        beneficiaireId: true,
        nom: true,
        dosage: true,
        frequence: true,
        dateDebut: true,
        dateFin: true,
        instructions: true,
        prixTotal: true,
        actif: true,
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

    return NextResponse.json({ traitements });
  } catch (error) {
    console.error("Erreur de lecture des traitements :", error);

    return NextResponse.json(
      { message: "Impossible de charger les traitements." },
      { status: 500 }
    );
  }
}

// --------------------------------------------------
// POST : AJOUTER UN TRAITEMENT
// ADMIN ET INFIRMIER UNIQUEMENT
// --------------------------------------------------

export async function POST(request: NextRequest) {
  try {
  const verification = await verifierAcces(request, [
  "ADMIN",
  "INFIRMIER",
  "STAGIAIRE",
]);

    if ("erreur" in verification) return verification.erreur;

    const body = await request.json();
    const resultat = validerDonnees(body);

    if ("erreur" in resultat) {
      return NextResponse.json(
        { message: resultat.erreur },
        { status: 400 }
      );
    }

    const donnees = resultat.donnees;

    const beneficiaire = await prisma.beneficiaire.findUnique({
      where: { id: donnees.beneficiaireId },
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

    const traitement = await prisma.traitement.create({
  data: {
    ...donnees,
    createurId: verification.utilisateur.id,
  },

      select: {
        id: true,
        beneficiaireId: true,
        nom: true,
        dosage: true,
        frequence: true,
        dateDebut: true,
        dateFin: true,
        instructions: true,
        prixTotal: true,
        actif: true,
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
        message: "Traitement enregistré avec succès.",
        traitement,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erreur d'enregistrement du traitement :", error);

    return NextResponse.json(
      { message: "Impossible d'enregistrer le traitement." },
      { status: 500 }
    );
  }
}

// --------------------------------------------------
// PUT : MODIFIER UN TRAITEMENT
// ADMIN ET INFIRMIER UNIQUEMENT
// --------------------------------------------------

export async function PUT(request: NextRequest) {
  try {
    const verification = await verifierAcces(request, [
      "ADMIN",
      "INFIRMIER",
    ]);

    if ("erreur" in verification) return verification.erreur;

    const body = await request.json();
    const id = Number(body.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return NextResponse.json(
        { message: "Identifiant du traitement invalide." },
        { status: 400 }
      );
    }

    const resultat = validerDonnees(body);

    if ("erreur" in resultat) {
      return NextResponse.json(
        { message: resultat.erreur },
        { status: 400 }
      );
    }

    const donnees = resultat.donnees;

    const traitementExistant = await prisma.traitement.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!traitementExistant) {
      return NextResponse.json(
        { message: "Traitement introuvable." },
        { status: 404 }
      );
    }

    const beneficiaire = await prisma.beneficiaire.findUnique({
      where: { id: donnees.beneficiaireId },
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

    const traitement = await prisma.traitement.update({
      where: { id },
      data: donnees,

      select: {
        id: true,
        beneficiaireId: true,
        nom: true,
        dosage: true,
        frequence: true,
        dateDebut: true,
        dateFin: true,
        instructions: true,
        prixTotal: true,
        actif: true,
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
      message: "Traitement modifié avec succès.",
      traitement,
    });
  } catch (error) {
    console.error("Erreur de modification du traitement :", error);

    return NextResponse.json(
      { message: "Impossible de modifier le traitement." },
      { status: 500 }
    );
  }
}

// --------------------------------------------------
// PATCH : ARRÊTER UN TRAITEMENT
// ADMIN ET INFIRMIER UNIQUEMENT
// --------------------------------------------------

export async function PATCH(request: NextRequest) {
  try {
    const verification = await verifierAcces(request, [
      "ADMIN",
      "INFIRMIER",
    ]);

    if ("erreur" in verification) return verification.erreur;

    const body = await request.json();
    const id = Number(body.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return NextResponse.json(
        { message: "Identifiant du traitement invalide." },
        { status: 400 }
      );
    }

    const traitementExistant = await prisma.traitement.findUnique({
      where: { id },
      select: { id: true, actif: true },
    });

    if (!traitementExistant) {
      return NextResponse.json(
        { message: "Traitement introuvable." },
        { status: 404 }
      );
    }

    if (!traitementExistant.actif) {
      return NextResponse.json(
        { message: "Ce traitement est déjà arrêté." },
        { status: 400 }
      );
    }

    const traitement = await prisma.traitement.update({
      where: { id },
      data: { actif: false },
      select: {
        id: true,
        nom: true,
        actif: true,
      },
    });

    return NextResponse.json({
      message: "Traitement arrêté avec succès.",
      traitement,
    });
  } catch (error) {
    console.error("Erreur d'arrêt du traitement :", error);

    return NextResponse.json(
      { message: "Impossible d'arrêter le traitement." },
      { status: 500 }
    );
  }
}