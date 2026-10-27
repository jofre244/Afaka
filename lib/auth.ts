
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export type AuthSession = {
  id: number;
  email: string;
  role: "ADMIN" | "INFIRMIER" | "STAGIAIRE";
  expiresAt: number;
};

export async function getAuthSession(): Promise<AuthSession | null> {
  try {
    const secret = process.env.AUTH_SECRET;

    if (!secret || secret.length < 32) {
      return null;
    }

    const cookieStore = await cookies();
    const token = cookieStore.get("auth_session")?.value;

    if (!token) {
      return null;
    }

    const parts = token.split(".");

    if (parts.length !== 2) {
      return null;
    }

    const [payload, signature] = parts;

    const expectedSignature = createHmac("sha256", secret)
      .update(payload)
      .digest("base64url");

    const receivedBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expectedSignature);

    if (
      receivedBuffer.length !== expectedBuffer.length ||
      !timingSafeEqual(receivedBuffer, expectedBuffer)
    ) {
      return null;
    }

    const decoded = Buffer.from(payload, "base64url").toString("utf8");
    const session = JSON.parse(decoded) as AuthSession;

    if (
      !Number.isInteger(session.id) ||
      session.id <= 0 ||
      typeof session.email !== "string" ||
      !["ADMIN", "INFIRMIER", "STAGIAIRE"].includes(session.role) ||
      typeof session.expiresAt !== "number" ||
      session.expiresAt <= Date.now()
    ) {
      return null;
    }

    return session;
  } catch {
    return null;
  }
}
