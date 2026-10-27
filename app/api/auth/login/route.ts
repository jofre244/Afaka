
import { createHmac } from "node:crypto";
import { NextResponse } from "next/server";
import { compare } from "bcryptjs";
import { prisma } from "../../../../lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return NextResponse.json(
        { message: "Veuillez saisir votre e-mail et votre mot de passe." },
        { status: 400 }
      );
    }

    const secret = process.env.AUTH_SECRET;

    if (!secret || secret.length < 32) {
      return NextResponse.json(
        { message: "La configuration de sécurité est incorrecte." },
        { status: 500 }
      );
    }

    const utilisateur = await prisma.utilisateur.findUnique({
      where: { email: email.trim().toLowerCase() },
    });

    if (!utilisateur || !utilisateur.actif) {
      return NextResponse.json(
        { message: "E-mail ou mot de passe incorrect." },
        { status: 401 }
      );
    }

    const motDePasseValide = await compare(
      password,
      utilisateur.motDePasse
    );

    if (!motDePasseValide) {
      return NextResponse.json(
        { message: "E-mail ou mot de passe incorrect." },
        { status: 401 }
      );
    }

    const destinations = {
      ADMIN: "/admin/tableau-de-bord",
      INFIRMIER: "/infirmier",
      STAGIAIRE: "/stagiaire",
    };

    const redirectTo = destinations[utilisateur.role];

    const expiresAt = Date.now() + 8 * 60 * 60 * 1000;

    const payload = Buffer.from(
      JSON.stringify({
        id: utilisateur.id,
        email: utilisateur.email,
        role: utilisateur.role,
        expiresAt,
      })
    ).toString("base64url");

    const signature = createHmac("sha256", secret)
      .update(payload)
      .digest("base64url");

    await prisma.utilisateur.update({
      where: { id: utilisateur.id },
      data: { derniereConnexion: new Date() },
    });

    const response = NextResponse.json({
      message: "Connexion réussie.",
      redirectTo,
      user: {
        id: utilisateur.id,
        nom: utilisateur.nom,
        prenom: utilisateur.prenom,
        email: utilisateur.email,
        role: utilisateur.role,
        doitChangerMotDePasse:
          utilisateur.doitChangerMotDePasse,
      },
    });

    response.cookies.set(
      "auth_session",
      `${payload}.${signature}`,
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        expires: new Date(expiresAt),
      }
    );

    return response;
  } catch (error) {
    console.error("Erreur de connexion :", error);

    return NextResponse.json(
      { message: "Une erreur est survenue lors de la connexion." },
      { status: 500 }
    );
  }
}
