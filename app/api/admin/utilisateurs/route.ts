
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { prisma } from "../../../../lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Role = "ADMIN" | "INFIRMIER" | "STAGIAIRE";

type DonneesSession = {
  id: number;
  email: string;
};

function verifierSession(
  token: string | undefined,
  secret: string
): DonneesSession | null {
  if (!token) return null;

  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;

    const [payload, signature] = parts;
    const attendue = createHmac("sha256", secret)
      .update(payload)
      .digest("base64url");

    const recueBuffer = Buffer.from(signature);
    const attendueBuffer = Buffer.from(attendue);

    if (
      recueBuffer.length !== attendueBuffer.length ||
      !timingSafeEqual(recueBuffer, attendueBuffer)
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
      adminId: null,
      reponse: NextResponse.json(
        { message: "Configuration de sécurité incorrecte." },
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
      adminId: null,
      reponse: NextResponse.json(
        { message: "Connexion administrateur requise." },
        { status: 401 }
      ),
    };
  }

  const admin = await prisma.utilisateur.findUnique({
    where: { id: session.id },
    select: { id: true, email: true, role: true, actif: true },
  });

  if (
    !admin ||
    !admin.actif ||
    admin.role !== "ADMIN" ||
    admin.email !== session.email
  ) {
    return {
      adminId: null,
      reponse: NextResponse.json(
        { message: "Accès administrateur refusé." },
        { status: 403 }
      ),
    };
  }

  return { adminId: admin.id, reponse: null };
}

function genererMotDePasseTemporaire() {
  return randomBytes(9).toString("hex");
}

function reponseErreur(message: string, status: number) {
  return NextResponse.json({ message }, { status });
}

// GET : liste des utilisateurs
export async function GET(request: NextRequest) {
  try {
    const verification = await verifierAdministrateur(request);
    if (verification.reponse) return verification.reponse;

    const utilisateurs = await prisma.utilisateur.findMany({
      select: {
        id: true,
        nom: true,
        prenom: true,
        telephone: true,
        email: true,
        role: true,
        actif: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(
      { utilisateurs },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Erreur GET utilisateurs :", error);
    return reponseErreur("Impossible de charger les utilisateurs.", 500);
  }
}

// POST : création d'un utilisateur
export async function POST(request: NextRequest) {
  try {
    const verification = await verifierAdministrateur(request);
    if (verification.reponse) return verification.reponse;

    const body: unknown = await request.json().catch(() => null);

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return reponseErreur("Les données envoyées sont invalides.", 400);
    }

    const donnees = body as Record<string, unknown>;
    const nom = typeof donnees.nom === "string" ? donnees.nom.trim() : "";
    const prenom =
      typeof donnees.prenom === "string" ? donnees.prenom.trim() : "";
    const telephone =
      typeof donnees.telephone === "string"
        ? donnees.telephone.trim()
        : "";
    const email =
      typeof donnees.email === "string"
        ? donnees.email.trim().toLowerCase()
        : "";
    const role = donnees.role;

    if (!nom || !prenom || !email || !role) {
      return reponseErreur(
        "Le nom, le prénom, l'e-mail et la fonction sont obligatoires.",
        400
      );
    }

    if (nom.length > 100 || prenom.length > 100) {
      return reponseErreur(
        "Le nom et le prénom ne doivent pas dépasser 100 caractères.",
        400
      );
    }

    if (telephone.length > 30) {
      return reponseErreur(
        "Le téléphone ne doit pas dépasser 30 caractères.",
        400
      );
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      email.length > 191
    ) {
      return reponseErreur(
        "Veuillez saisir une adresse e-mail valide.",
        400
      );
    }

    if (
      typeof role !== "string" ||
      !["ADMIN", "INFIRMIER", "STAGIAIRE"].includes(role)
    ) {
      return reponseErreur("La fonction sélectionnée est invalide.", 400);
    }

    const existant = await prisma.utilisateur.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existant) {
      return reponseErreur(
        "Cette adresse e-mail est déjà utilisée.",
        409
      );
    }

    const motDePasseTemporaire = genererMotDePasseTemporaire();
    const motDePasse = await hash(motDePasseTemporaire, 12);

    const utilisateur = await prisma.utilisateur.create({
      data: {
        nom,
        prenom,
        telephone: telephone || null,
        email,
        motDePasse,
        role: role as Role,
        actif: true,
        doitChangerMotDePasse: true,
      },
      select: {
        id: true,
        nom: true,
        prenom: true,
        telephone: true,
        email: true,
        role: true,
        actif: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        message: "Utilisateur créé avec succès.",
        utilisateur,
        motDePasseTemporaire,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erreur POST utilisateurs :", error);
    return reponseErreur("Impossible de créer cet utilisateur.", 500);
  }
}

// PATCH : modification ou activation/désactivation
export async function PATCH(request: NextRequest) {
  try {
    const verification = await verifierAdministrateur(request);
    if (verification.reponse) return verification.reponse;

    const body: unknown = await request.json().catch(() => null);

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return reponseErreur("Les données envoyées sont invalides.", 400);
    }

    const donnees = body as Record<string, unknown>;
    const id = donnees.id;

    if (typeof id !== "number" || !Number.isSafeInteger(id) || id <= 0) {
      return reponseErreur("Identifiant utilisateur invalide.", 400);
    }

    const utilisateurExistant = await prisma.utilisateur.findUnique({
      where: { id },
      select: { id: true, role: true, actif: true, email: true },
    });

    if (!utilisateurExistant) {
      return reponseErreur("Utilisateur introuvable.", 404);
    }

    // Désactiver ou réactiver un compte
    if (donnees.action === "toggle") {
      if (id === verification.adminId && utilisateurExistant.actif) {
        return reponseErreur(
          "Vous ne pouvez pas désactiver votre propre compte.",
          400
        );
      }

      if (
        utilisateurExistant.role === "ADMIN" &&
        utilisateurExistant.actif
      ) {
        const adminsActifs = await prisma.utilisateur.count({
          where: { role: "ADMIN", actif: true },
        });

        if (adminsActifs <= 1) {
          return reponseErreur(
            "Impossible de désactiver le dernier administrateur actif.",
            400
          );
        }
      }

      const utilisateur = await prisma.utilisateur.update({
        where: { id },
        data: { actif: !utilisateurExistant.actif },
        select: {
          id: true,
          nom: true,
          prenom: true,
          telephone: true,
          email: true,
          role: true,
          actif: true,
          createdAt: true,
        },
      });

      return NextResponse.json({
        message: utilisateur.actif
          ? "Compte réactivé avec succès."
          : "Compte désactivé avec succès.",
        utilisateur,
      });
    }

    // Modifier les informations du compte
    const nom = typeof donnees.nom === "string" ? donnees.nom.trim() : "";
    const prenom =
      typeof donnees.prenom === "string" ? donnees.prenom.trim() : "";
    const telephone =
      typeof donnees.telephone === "string"
        ? donnees.telephone.trim()
        : "";
    const email =
      typeof donnees.email === "string"
        ? donnees.email.trim().toLowerCase()
        : "";
    const role = donnees.role;

    if (!nom || !prenom || !email || !role) {
      return reponseErreur(
        "Le nom, le prénom, l'e-mail et la fonction sont obligatoires.",
        400
      );
    }

    if (nom.length > 100 || prenom.length > 100) {
      return reponseErreur(
        "Le nom et le prénom ne doivent pas dépasser 100 caractères.",
        400
      );
    }

    if (telephone.length > 30) {
      return reponseErreur(
        "Le téléphone ne doit pas dépasser 30 caractères.",
        400
      );
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      email.length > 191
    ) {
      return reponseErreur("Adresse e-mail invalide.", 400);
    }

    if (
      typeof role !== "string" ||
      !["ADMIN", "INFIRMIER", "STAGIAIRE"].includes(role)
    ) {
      return reponseErreur(
        "La fonction sélectionnée est invalide.",
        400
      );
    }

    if (id === verification.adminId && role !== "ADMIN") {
      return reponseErreur(
        "Vous ne pouvez pas retirer votre propre rôle administrateur.",
        400
      );
    }

    if (
      utilisateurExistant.role === "ADMIN" &&
      role !== "ADMIN" &&
      utilisateurExistant.actif
    ) {
      const adminsActifs = await prisma.utilisateur.count({
        where: { role: "ADMIN", actif: true },
      });

      if (adminsActifs <= 1) {
        return reponseErreur(
          "Impossible de retirer le rôle du dernier administrateur actif.",
          400
        );
      }
    }

    const emailExistant = await prisma.utilisateur.findUnique({
      where: { email },
      select: { id: true },
    });

    if (emailExistant && emailExistant.id !== id) {
      return reponseErreur(
        "Cette adresse e-mail est déjà utilisée.",
        409
      );
    }

    const utilisateur = await prisma.utilisateur.update({
      where: { id },
      data: {
        nom,
        prenom,
        telephone: telephone || null,
        email,
        role: role as Role,
      },
      select: {
        id: true,
        nom: true,
        prenom: true,
        telephone: true,
        email: true,
        role: true,
        actif: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      message: "Utilisateur modifié avec succès.",
      utilisateur,
    });
  } catch (error) {
    console.error("Erreur PATCH utilisateurs :", error);
    return reponseErreur("Impossible de traiter cette action.", 500);
  }
}

// DELETE : suppression d'un utilisateur
export async function DELETE(request: NextRequest) {
  try {
    const verification = await verifierAdministrateur(request);
    if (verification.reponse) return verification.reponse;

    const body: unknown = await request.json().catch(() => null);

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return reponseErreur("Les données envoyées sont invalides.", 400);
    }

    const donnees = body as Record<string, unknown>;
    const id = donnees.id;

    if (typeof id !== "number" || !Number.isSafeInteger(id) || id <= 0) {
      return reponseErreur("Identifiant utilisateur invalide.", 400);
    }

    // Empêcher l'administrateur de supprimer son propre compte.
    if (id === verification.adminId) {
      return reponseErreur(
        "Vous ne pouvez pas supprimer votre propre compte.",
        400
      );
    }

    const utilisateur = await prisma.utilisateur.findUnique({
      where: { id },
      select: {
        id: true,
        nom: true,
        prenom: true,
        role: true,
        actif: true,
      },
    });

    if (!utilisateur) {
      return reponseErreur("Utilisateur introuvable.", 404);
    }

    // Conserver au moins un administrateur actif.
    if (utilisateur.role === "ADMIN" && utilisateur.actif) {
      const adminsActifs = await prisma.utilisateur.count({
        where: { role: "ADMIN", actif: true },
      });

      if (adminsActifs <= 1) {
        return reponseErreur(
          "Impossible de supprimer le dernier administrateur actif.",
          400
        );
      }
    }

    await prisma.utilisateur.delete({
      where: { id },
    });

    return NextResponse.json({
      message: `Le compte de ${utilisateur.prenom} ${utilisateur.nom} a été supprimé.`,
    });
  } catch (error) {
    console.error("Erreur DELETE utilisateur :", error);

    return reponseErreur(
      "Impossible de supprimer ce compte. Il est peut-être lié à des données existantes.",
      500
    );
  }
}