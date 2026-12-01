import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { compare, hash } from "bcryptjs";
import { prisma } from "../../../../lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SessionPayload = {
  id: number;
  email: string;
  role: "ADMIN";
  expiresAt: number;
};

type AdministrateurConnecte = {
  id: number;
  nom: string;
  prenom: string;
  telephone: string | null;
  email: string;
  role: string;
  actif: boolean;
  motDePasse: string;
};

type ResultatVerificationAdmin =
  | { erreur: NextResponse }
  | { administrateur: AdministrateurConnecte; expiresAt: number };

function reponseErreur(message: string, status: number) {
  return NextResponse.json({ message }, { status });
}

async function verifierAdministrateur(
  request: NextRequest
): Promise<ResultatVerificationAdmin> {
  const secret = process.env.AUTH_SECRET;

  if (!secret || secret.length < 32) {
    return {
      erreur: reponseErreur(
        "La configuration de sécurité est incorrecte.",
        500
      ),
    };
  }

  const token = request.cookies.get("auth_session")?.value;

  if (!token) {
    return { erreur: reponseErreur("Session non authentifiée.", 401) };
  }

  try {
    const parties = token.split(".");

    if (parties.length !== 2) {
      return { erreur: reponseErreur("Session invalide.", 401) };
    }

    const [payload, signature] = parties;
    const signatureAttendue = createHmac("sha256", secret)
      .update(payload)
      .digest("base64url");

    const signatureBuffer = Buffer.from(signature);
    const signatureAttendueBuffer = Buffer.from(signatureAttendue);

    if (
      signatureBuffer.length !== signatureAttendueBuffer.length ||
      !timingSafeEqual(signatureBuffer, signatureAttendueBuffer)
    ) {
      return {
        erreur: reponseErreur("Signature de session invalide.", 401),
      };
    }

    const session = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as SessionPayload;

    if (
      !Number.isInteger(session.id) ||
      typeof session.email !== "string" ||
      session.role !== "ADMIN" ||
      typeof session.expiresAt !== "number" ||
      session.expiresAt <= Date.now()
    ) {
      return {
        erreur: reponseErreur("Session expirée ou invalide.", 401),
      };
    }

    const administrateur = await prisma.utilisateur.findUnique({
      where: { id: session.id },
      select: {
        id: true,
        nom: true,
        prenom: true,
        telephone: true,
        email: true,
        role: true,
        actif: true,
        motDePasse: true,
      },
    });

    if (
      !administrateur ||
      !administrateur.actif ||
      administrateur.role !== "ADMIN" ||
      administrateur.email !== session.email
    ) {
      return {
        erreur: reponseErreur("Accès administrateur refusé.", 403),
      };
    }

    return {
      administrateur,
      expiresAt: session.expiresAt,
    };
  } catch {
    return { erreur: reponseErreur("Session invalide.", 401) };
  }
}

function texteOptionnel(
  valeur: unknown,
  longueurMax: number
): string | null | undefined {
  if (valeur === undefined) return undefined;
  if (valeur === null) return null;
  if (typeof valeur !== "string") return undefined;

  const resultat = valeur.trim();
  if (resultat.length > longueurMax) return undefined;

  return resultat || null;
}

async function obtenirAssociation() {
  const existante = await prisma.parametreAssociation.findUnique({
    where: { id: 1 },
  });

  if (existante) return existante;

  try {
    return await prisma.parametreAssociation.create({
      data: { id: 1, nom: "AFAKA" },
    });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      const ligne = await prisma.parametreAssociation.findUnique({
        where: { id: 1 },
      });
      if (ligne) return ligne;
    }
    throw error;
  }
}

async function obtenirPreferences() {
  const existantes = await prisma.preferenceApplication.findUnique({
    where: { id: 1 },
  });

  if (existantes) return existantes;

  try {
    return await prisma.preferenceApplication.create({ data: { id: 1 } });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      const ligne = await prisma.preferenceApplication.findUnique({
        where: { id: 1 },
      });
      if (ligne) return ligne;
    }
    throw error;
  }
}

// Récupération des paramètres
export async function GET(request: NextRequest) {
  try {
    const session = await verifierAdministrateur(request);
    if ("erreur" in session) return session.erreur;

    const administrateur = await prisma.utilisateur.findUnique({
      where: { id: session.administrateur.id },
      select: {
        id: true,
        nom: true,
        prenom: true,
        telephone: true,
        email: true,
      },
    });

    if (!administrateur) {
      return reponseErreur("Administrateur introuvable.", 404);
    }

    const [association, preferences] = await Promise.all([
      obtenirAssociation(),
      obtenirPreferences(),
    ]);

    return NextResponse.json({ administrateur, association, preferences });
  } catch (error) {
    console.error("Erreur de récupération des paramètres :", error);
    return reponseErreur("Impossible de récupérer les paramètres.", 500);
  }
}

// Enregistrement des paramètres
export async function PATCH(request: NextRequest) {
  try {
    const session = await verifierAdministrateur(request);
    if ("erreur" in session) return session.erreur;

    const donneesRecues: unknown = await request.json();
    if (
      !donneesRecues ||
      typeof donneesRecues !== "object" ||
      Array.isArray(donneesRecues)
    ) {
      return reponseErreur("Données invalides.", 400);
    }

    const body = donneesRecues as Record<string, unknown>;

    // PARAMÈTRES DE L'ASSOCIATION
    if (body.section === "association") {
      const nom = texteOptionnel(body.nom, 150);

      if (!nom || typeof nom !== "string") {
        return reponseErreur(
          "Le nom de l'association est obligatoire.",
          400
        );
      }

      const logoUrl = texteOptionnel(body.logoUrl, 500);
      const adresse = texteOptionnel(body.adresse, 255);
      const telephone = texteOptionnel(body.telephone, 30);
      const email = texteOptionnel(body.email, 191);

      if (
        logoUrl === undefined ||
        adresse === undefined ||
        telephone === undefined ||
        email === undefined
      ) {
        return reponseErreur("Certains champs sont invalides.", 400);
      }

      if (
        email &&
        typeof email === "string" &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      ) {
        return reponseErreur(
          "L'adresse e-mail de l'association est invalide.",
          400
        );
      }

      const association = await prisma.parametreAssociation.upsert({
        where: { id: 1 },
        update: { nom, logoUrl, adresse, telephone, email },
        create: { id: 1, nom, logoUrl, adresse, telephone, email },
      });

      return NextResponse.json({
        message: "Les informations de l'association ont été enregistrées.",
        association,
      });
    }

    // PRÉFÉRENCES DE L'APPLICATION
    if (body.section === "preferences") {
      const donnees: {
        langue?: string;
        theme?: string;
        formatDate?: string;
      } = {};

      if (body.langue !== undefined) {
        if (typeof body.langue !== "string" || !["fr", "mg"].includes(body.langue)) {
          return reponseErreur("Langue non prise en charge.", 400);
        }
        donnees.langue = body.langue;
      }

      if (body.theme !== undefined) {
        if (
          typeof body.theme !== "string" ||
          !["CLAIR", "SOMBRE"].includes(body.theme)
        ) {
          return reponseErreur("Thème non pris en charge.", 400);
        }
        donnees.theme = body.theme;
      }

      if (body.formatDate !== undefined) {
        if (
          typeof body.formatDate !== "string" ||
          !["DD/MM/YYYY", "YYYY-MM-DD"].includes(body.formatDate)
        ) {
          return reponseErreur("Format de date non pris en charge.", 400);
        }
        donnees.formatDate = body.formatDate;
      }

      if (Object.keys(donnees).length === 0) {
        return reponseErreur("Aucune préférence à enregistrer.", 400);
      }

      const preferences = await prisma.preferenceApplication.upsert({
        where: { id: 1 },
        update: donnees,
        create: { id: 1, ...donnees },
      });

      return NextResponse.json({
        message: "Les préférences ont été enregistrées.",
        preferences,
      });
    }

    // PROFIL ADMINISTRATEUR
    if (body.section === "profil") {
      const nom = texteOptionnel(body.nom, 100);
      const prenom = texteOptionnel(body.prenom, 100);
      const telephone = texteOptionnel(body.telephone, 30);
      const email = texteOptionnel(body.email, 191);

      if (
        !nom ||
        typeof nom !== "string" ||
        !prenom ||
        typeof prenom !== "string" ||
        !email ||
        typeof email !== "string"
      ) {
        return reponseErreur(
          "Le nom, le prénom et l'e-mail sont obligatoires.",
          400
        );
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return reponseErreur("L'adresse e-mail est invalide.", 400);
      }

      if (telephone === undefined) {
        return reponseErreur("Le numéro de téléphone est invalide.", 400);
      }

      const emailExistant = await prisma.utilisateur.findUnique({
        where: { email },
        select: { id: true },
      });

      if (
        emailExistant &&
        emailExistant.id !== session.administrateur.id
      ) {
        return reponseErreur(
          "Cette adresse e-mail est déjà utilisée.",
          409
        );
      }

      const ancienEmail = session.administrateur.email;
      const secret = process.env.AUTH_SECRET;

      if (email !== ancienEmail && (!secret || secret.length < 32)) {
        return reponseErreur(
          "La configuration de sécurité est incorrecte.",
          500
        );
      }

      const administrateur = await prisma.utilisateur.update({
        where: { id: session.administrateur.id },
        data: { nom, prenom, telephone, email },
        select: {
          id: true,
          nom: true,
          prenom: true,
          telephone: true,
          email: true,
        },
      });

      const response = NextResponse.json({
        message: "Le profil administrateur a été modifié avec succès.",
        administrateur,
      });

      // Renouveler la session si l'adresse e-mail change.
      if (email !== ancienEmail && secret) {
        const nouveauPayload = Buffer.from(
          JSON.stringify({
            id: administrateur.id,
            email: administrateur.email,
            role: "ADMIN",
            expiresAt: session.expiresAt,
          })
        ).toString("base64url");

        const nouvelleSignature = createHmac("sha256", secret)
          .update(nouveauPayload)
          .digest("base64url");

        response.cookies.set(
          "auth_session",
          `${nouveauPayload}.${nouvelleSignature}`,
          {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            expires: new Date(session.expiresAt),
          }
        );
      }

      return response;
    }

    // MODIFICATION DU MOT DE PASSE
    if (body.section === "motDePasse") {
      if (
        typeof body.ancienMotDePasse !== "string" ||
        typeof body.nouveauMotDePasse !== "string" ||
        !body.ancienMotDePasse ||
        !body.nouveauMotDePasse
      ) {
        return reponseErreur(
          "Veuillez remplir les deux champs du mot de passe.",
          400
        );
      }

      if (body.nouveauMotDePasse.length < 8) {
        return reponseErreur(
          "Le nouveau mot de passe doit contenir au moins 8 caractères.",
          400
        );
      }

      const motDePasseValide = await compare(
        body.ancienMotDePasse,
        session.administrateur.motDePasse
      );

      if (!motDePasseValide) {
        return reponseErreur("L'ancien mot de passe est incorrect.", 400);
      }

      const nouveauHash = await hash(body.nouveauMotDePasse, 12);

      await prisma.utilisateur.update({
        where: { id: session.administrateur.id },
        data: {
          motDePasse: nouveauHash,
          doitChangerMotDePasse: false,
        },
      });

      return NextResponse.json({
        message: "Le mot de passe a été modifié avec succès.",
      });
    }

    return reponseErreur("Section de paramètres inconnue.", 400);
  } catch (error) {
    console.error("Erreur d'enregistrement des paramètres :", error);
    return reponseErreur(
      "Une erreur est survenue pendant l'enregistrement.",
      500
    );
  }
}