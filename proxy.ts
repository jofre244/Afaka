
import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

const destinations: Record<string, string> = {
  ADMIN: "/admin/tableau-de-bord",
  INFIRMIER: "/infirmier",
  STAGIAIRE: "/stagiaire",
};

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (pathname === "/") {
    return NextResponse.redirect(new URL("/connexion", request.url));
  }

  const roleRequis = pathname.startsWith("/admin")
    ? "ADMIN"
    : pathname.startsWith("/infirmier")
      ? "INFIRMIER"
      : pathname.startsWith("/stagiaire")
        ? "STAGIAIRE"
        : null;

  if (!roleRequis) {
    return NextResponse.next();
  }

  const token = request.cookies.get("auth_session")?.value;
  const secret = process.env.AUTH_SECRET;

  function redirigerConnexion() {
    const response = NextResponse.redirect(
      new URL("/connexion", request.url)
    );

    response.cookies.set("auth_session", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      expires: new Date(0),
    });

    return response;
  }

  if (!token || !secret || secret.length < 32) {
    return redirigerConnexion();
  }

  try {
    const parts = token.split(".");

    if (parts.length !== 2) {
      return redirigerConnexion();
    }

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
      return redirigerConnexion();
    }

    const data = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    );

    if (
      typeof data.id !== "number" ||
      typeof data.email !== "string" ||
      typeof data.expiresAt !== "number" ||
      data.expiresAt <= Date.now() ||
      !destinations[data.role]
    ) {
      return redirigerConnexion();
    }

    if (data.role !== roleRequis) {
      return NextResponse.redirect(
        new URL(destinations[data.role], request.url)
      );
    }

    return NextResponse.next();
  } catch {
    return redirigerConnexion();
  }
}

export const config = {
  matcher: [
    "/",
    "/admin/:path*",
    "/infirmier/:path*",
    "/stagiaire/:path*",
  ],
};