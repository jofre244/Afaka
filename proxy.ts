
import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // La racine du site redirige vers la connexion.
  if (pathname === "/") {
    return NextResponse.redirect(
      new URL("/connexion", request.url)
    );
  }

  // La page de connexion reste accessible à tous.
  if (pathname === "/connexion") {
    return NextResponse.next();
  }

  // Protéger l'espace administrateur.
  if (pathname.startsWith("/admin")) {
    const token = request.cookies.get("auth_session")?.value;
    const secret = process.env.AUTH_SECRET;

    if (!token || !secret) {
      return NextResponse.redirect(
        new URL("/connexion", request.url)
      );
    }

    try {
      const parts = token.split(".");

      if (parts.length !== 2) {
        throw new Error("Session invalide");
      }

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
        throw new Error("Signature invalide");
      }

      const data = JSON.parse(
        Buffer.from(payload, "base64url").toString("utf8")
      );

      if (
        typeof data.email !== "string" ||
        data.role !== "ADMIN" ||
        typeof data.expiresAt !== "number" ||
        data.expiresAt <= Date.now()
      ) {
        throw new Error("Session invalide ou expirée");
      }

      return NextResponse.next();
    } catch {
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
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/admin/:path*"],
};
