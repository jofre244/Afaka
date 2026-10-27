
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { prisma } from "../../../../lib/prisma";

export const runtime = "nodejs";

function verifierSession(token: string | undefined, secret: string) {
  if (!token) return null;

  try {
    const parts = token.split(".");
    if (parts.length !== 2) return null;

    const [payload, signature] = parts;

    const expectedSignature = createHmac("sha256", secret)
      .update(payload)
      .digest("base64url");

    const received = Buffer.from(signature);
    const expected = Buffer.from(expectedSignature);

    if (
      received.length !== expected.length ||
      !timingSafeEqual(received, expected)
    ) {
      return null;
    }

    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    );

    if (
      typeof data.id !== "number" ||
      typeof data.email !== "string" ||
      data.role !== "ADMIN" ||
      typeof data.expiresAt !== "number" ||
      data.expiresAt <= Date.now()
    ) {
      return null;
    }

    return { id: data.id, email: data.email };
  } catch {
    return null;
  }
}

function genererMotDePasseTemporaire() {
  // 18 caractères hexadécimaux aléatoires, faciles à copier.
  return randomBytes(9).toString("hex");
}

export async function POST(request: NextRequest) {
  try {
    const secret = process.env.AUTH_SECRET;

    if (!secret || secret.length < 32) {
      return NextResponse.json(
        { message: "La configuration de sécurité est incorrecte." },
        { status: 500 }
      );
    }

    const session = verifierSession(
      request.cookies.get("auth_session")?.value,
      secret
    );

    if (!session) {
      return NextResponse.json(
        { message: "Connexion administrateur requise." },
        { status: 401 }
      );
    }

    // Vérifier aussi en base que le compte est toujours actif et administrateur.
    const admin = await prisma.utilisateur.findUnique({
      where: { id: session.id },
      select: { id: true, role: true, actif: true, email: true },
    });

    if (
      !admin ||
      !admin.actif ||
      admin.role !== "ADMIN" ||
      admin.email !== session.email
    ) {
      return NextResponse.json(
        { message: "Vous n'êtes pas autorisé à créer un utilisateur." },
        { status: 403 }
      );
    }

    const body = await request.json();

    const nom = typeof body.nom === "string" ? body.nom.trim() : "";
    const prenom = typeof body.prenom === "string" ? body.prenom.trim() : "";
    const telephone =
      typeof body.telephone === "string" ? body.telephone.trim() : "";
    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";
    const role = body.role;

    if (!nom || !prenom || !email || !role) {
      return NextResponse.json(
        { message: "Veuillez remplir le nom, le prénom, l'e-mail et la fonction." },
        { status: 400 }
      );
    }

    if (nom.length > 100 || prenom.length > 100) {
      return NextResponse.json(
        { message: "Le nom et le prénom ne doivent pas dépasser 100 caractères." },
        { status: 400 }
      );
    }

    if (telephone.length > 30) {
      return NextResponse.json(
        { message: "Le téléphone ne doit pas dépasser 30 caractères." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 191) {
      return NextResponse.json(
        { message: "Veuillez saisir une adresse e-mail valide." },
        { status: 400 }
      );
    }

    if (!["ADMIN", "INFIRMIER", "STAGIAIRE"].includes(role)) {
      return NextResponse.json(
        { message: "La fonction sélectionnée est invalide." },
        { status: 400 }
      );
    }

    const existant = await prisma.utilisateur.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existant) {
      return NextResponse.json(
        { message: "Cette adresse e-mail est déjà utilisée." },
        { status: 409 }
      );
    }

    const motDePasseTemporaire = genererMotDePasseTemporaire();
    const motDePasseHache = await hash(motDePasseTemporaire, 12);

    const utilisateur = await prisma.utilisateur.create({
      data: {
        nom,
        prenom,
        telephone: telephone || null,
        email,
        motDePasse: motDePasseHache,
        role,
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
        createdAt: true,
      },
    });

    // Le mot de passe en clair n'est renvoyé qu'une seule fois à l'administrateur.
    return NextResponse.json(
      {
        message: "Utilisateur créé avec succès.",
        utilisateur,
        motDePasseTemporaire,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erreur de création d'utilisateur :", error);

    return NextResponse.json(
      { message: "Impossible de créer cet utilisateur. Vérifiez les données et réessayez." },
      { status: 500 }
    );
  }
}
