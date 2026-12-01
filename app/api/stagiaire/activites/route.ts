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

// Vérifier que le stagiaire est connecté et actif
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
        { message: "Accès réservé aux stagiaires actifs." },
        { status: 403 }
      ),
    };
  }

  return { utilisateur };
}

// GET : récupérer uniquement les activités du stagiaire connecté
export async function GET(request: NextRequest) {
  try {
    const verification = await verifierAcces(request);

    if ("erreur" in verification) {
      return verification.erreur;
    }

    const createurId = verification.utilisateur.id;

    const [consultations, constantes, traitements, rendezVous] =
      await Promise.all([
        prisma.consultation.findMany({
          where: { createurId },
          orderBy: { createdAt: "desc" },
          take: 100,
          select: {
            id: true,
            createdAt: true,
            dateConsultation: true,
            motif: true,
            diagnostic: true,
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
        }),

        prisma.constante.findMany({
          where: { createurId },
          orderBy: { createdAt: "desc" },
          take: 100,
          select: {
            id: true,
            createdAt: true,
            dateMesure: true,
            temperature: true,
            tensionArterielle: true,
            frequenceCardiaque: true,
            frequenceRespiratoire: true,
            saturationOxygene: true,
            poids: true,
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
        }),

        prisma.traitement.findMany({
          where: { createurId },
          orderBy: { createdAt: "desc" },
          take: 100,
          select: {
            id: true,
            createdAt: true,
            nom: true,
            dosage: true,
            frequence: true,
            dateDebut: true,
            dateFin: true,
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
        }),

        prisma.rendezVous.findMany({
          where: { createurId },
          orderBy: { createdAt: "desc" },
          take: 100,
          select: {
            id: true,
            createdAt: true,
            dateHeure: true,
            motif: true,
            statut: true,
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
        }),
      ]);

    const activites = [
      ...consultations.map((item) => ({
        id: `consultation-${item.id}`,
        type: "CONSULTATION",
        date: item.createdAt,
        beneficiaire: item.beneficiaire,
        details: item.motif,
        complement: item.diagnostic || item.observations || "",
      })),

      ...constantes.map((item) => ({
        id: `constante-${item.id}`,
        type: "CONSTANTE",
        date: item.createdAt,
        beneficiaire: item.beneficiaire,
        details: "Enregistrement des constantes",
        complement: [
          item.temperature !== null
            ? `Température : ${item.temperature} °C`
            : "",
          item.tensionArterielle
            ? `Tension : ${item.tensionArterielle}`
            : "",
          item.frequenceCardiaque !== null
            ? `Fréquence cardiaque : ${item.frequenceCardiaque} bpm`
            : "",
          item.frequenceRespiratoire !== null
            ? `Fréquence respiratoire : ${item.frequenceRespiratoire}`
            : "",
          item.saturationOxygene !== null
            ? `Saturation : ${item.saturationOxygene} %`
            : "",
          item.poids !== null ? `Poids : ${item.poids} kg` : "",
          item.observations || "",
        ]
          .filter(Boolean)
          .join(" · "),
      })),

      ...traitements.map((item) => ({
        id: `traitement-${item.id}`,
        type: "TRAITEMENT",
        date: item.createdAt,
        beneficiaire: item.beneficiaire,
        details: item.nom,
        complement: [
          item.dosage || "",
          item.frequence || "",
        ]
          .filter(Boolean)
          .join(" · "),
      })),

      ...rendezVous.map((item) => ({
        id: `rendez-vous-${item.id}`,
        type: "RENDEZ_VOUS",
        date: item.createdAt,
        beneficiaire: item.beneficiaire,
        details: item.motif,
        complement: `Prévu le ${item.dateHeure.toLocaleString("fr-FR")} · Statut : ${item.statut}`,
      })),
    ].sort(
      (a, b) =>
        new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    return NextResponse.json({ activites });
  } catch (error) {
    console.error("Erreur de chargement du journal de stage :", error);

    return NextResponse.json(
      { message: "Impossible de charger le journal de stage." },
      { status: 500 }
    );
  }
}