
import {
  createHmac,
  timingSafeEqual,
  randomUUID,
} from "node:crypto";
import { Readable } from "node:stream";
import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { prisma } from "../../../../../lib/prisma";

export const runtime = "nodejs";

type Sexe = "MASCULIN" | "FEMININ" | "AUTRE";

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
      !["ADMIN", "INFIRMIER"].includes(donnees.role) ||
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

async function verifierAcces(request: NextRequest) {
  const secret = process.env.AUTH_SECRET;

  if (!secret || secret.length < 32) {
    return {
      ok: false as const,
      response: NextResponse.json(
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
      ok: false as const,
      response: NextResponse.json(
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
    !["ADMIN", "INFIRMIER"].includes(utilisateur.role) ||
    utilisateur.email !== session.email
  ) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { message: "Accès réservé à un administrateur ou une infirmière active." },
        { status: 403 }
      ),
    };
  }

  return { ok: true as const, utilisateur };
}

function texteCellule(valeur: ExcelJS.CellValue): string {
  if (valeur === null || valeur === undefined) return "";

  if (valeur instanceof Date) {
    return valeur.toISOString().slice(0, 10);
  }

  if (typeof valeur === "object") {
    if ("text" in valeur && typeof valeur.text === "string") {
      return valeur.text.trim();
    }

    if ("result" in valeur) {
      return String(valeur.result ?? "").trim();
    }

    if ("richText" in valeur && Array.isArray(valeur.richText)) {
      return valeur.richText.map((part) => part.text).join("").trim();
    }
  }

  return String(valeur).trim();
}

function normaliserEntete(valeur: string): string {
  return valeur
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function convertirDate(valeur: ExcelJS.CellValue): Date | null {
  if (valeur === null || valeur === undefined || valeur === "") {
    return null;
  }

  let dateTexte = "";

  if (valeur instanceof Date) {
    dateTexte = valeur.toISOString().slice(0, 10);
  } else if (typeof valeur === "number") {
    const dateExcel = new Date(
      Date.UTC(1899, 11, 30) + Math.floor(valeur) * 86400000
    );
    dateTexte = dateExcel.toISOString().slice(0, 10);
  } else {
    const texte = texteCellule(valeur);

    const formatISO = texte.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const formatFR = texte.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);

    if (formatISO) {
      dateTexte = texte;
    } else if (formatFR) {
      dateTexte = `${formatFR[3]}-${formatFR[2]}-${formatFR[1]}`;
    } else {
      throw new Error("Format de date invalide. Utilisez JJ/MM/AAAA ou AAAA-MM-JJ.");
    }
  }

  const date = new Date(`${dateTexte}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== dateTexte ||
    date > new Date()
  ) {
    throw new Error("Date de naissance invalide ou située dans le futur.");
  }

  return date;
}


// GET : exporter les bénéficiaires en Excel ou CSV
export async function GET(request: NextRequest) {
  try {
    const verification = await verifierAcces(request);
    if (!verification.ok) return verification.response;

    const format = request.nextUrl.searchParams.get("format") || "excel";

    if (!["excel", "csv"].includes(format)) {
      return NextResponse.json(
        { message: "Format demandé invalide. Utilisez excel ou csv." },
        { status: 400 }
      );
    }

    const beneficiaires = await prisma.beneficiaire.findMany({
      where: { statut: "ACTIF" },
      orderBy: { nom: "asc" },
      select: {
        numeroDossier: true,
        nom: true,
        prenom: true,
        classe: true,
        sexe: true,
        dateNaissance: true,
        telephoneParent: true,
        statut: true,
      },
    });

    const workbook = new ExcelJS.Workbook();
    const feuille = workbook.addWorksheet("Beneficiaires");

    feuille.columns = [
      { header: "numeroDossier", key: "numeroDossier", width: 28 },
      { header: "nom", key: "nom", width: 22 },
      { header: "prenom", key: "prenom", width: 22 },
      { header: "classe", key: "classe", width: 18 },
      { header: "sexe", key: "sexe", width: 15 },
      { header: "dateNaissance", key: "dateNaissance", width: 18 },
      { header: "telephoneParent", key: "telephoneParent", width: 22 },
      { header: "statut", key: "statut", width: 15 },
    ];

    for (const beneficiaire of beneficiaires) {
      feuille.addRow({
        ...beneficiaire,
        dateNaissance: beneficiaire.dateNaissance
          ? beneficiaire.dateNaissance.toISOString().slice(0, 10)
          : "",
      });
    }

    if (format === "csv") {
      const contenu = await workbook.csv.writeBuffer();
      const csv = Buffer.concat([
        Buffer.from([0xef, 0xbb, 0xbf]),
        Buffer.from(contenu),
      ]);

      return new NextResponse(new Uint8Array(csv), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="beneficiaires.csv"',
        },
      });
    }

    const contenu = await workbook.xlsx.writeBuffer();

    return new NextResponse(new Uint8Array(contenu), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition":
          'attachment; filename="beneficiaires.xlsx"',
      },
    });
  } catch (error) {
    console.error("Erreur export bénéficiaires :", error);

    return NextResponse.json(
      { message: "Impossible d'exporter les bénéficiaires." },
      { status: 500 }
    );
  }
}

// POST : importer les bénéficiaires depuis Excel ou CSV
export async function POST(request: NextRequest) {
  try {
    const verification = await verifierAcces(request);
    if (!verification.ok) return verification.response;

    const formulaire = await request.formData();
    const fichier = formulaire.get("fichier");

    if (!(fichier instanceof File)) {
      return NextResponse.json(
        { message: "Veuillez sélectionner un fichier Excel ou CSV." },
        { status: 400 }
      );
    }

    if (fichier.size === 0 || fichier.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { message: "Le fichier doit avoir une taille comprise entre 1 octet et 5 Mo." },
        { status: 400 }
      );
    }

    const extension = fichier.name.split(".").pop()?.toLowerCase();

    if (!["xlsx", "csv"].includes(extension || "")) {
      return NextResponse.json(
        { message: "Format non accepté. Sélectionnez un fichier .xlsx ou .csv." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await fichier.arrayBuffer());
    const workbook = new ExcelJS.Workbook();

    if (extension === "xlsx") {
      await workbook.xlsx.load(buffer as never);
    } else {
      await workbook.csv.read(Readable.from([buffer]));
    }

    const feuille = workbook.worksheets[0];

    if (!feuille || feuille.rowCount < 2) {
      return NextResponse.json(
        { message: "Le fichier ne contient aucune ligne de données." },
        { status: 400 }
      );
    }

    const entetes: Record<string, number> = {};

    feuille.getRow(1).eachCell((cell, index) => {
      entetes[normaliserEntete(texteCellule(cell.value))] = index;
    });

    const colonnesObligatoires = [
      "nom",
      "prenom",
      "classe",
      "sexe",
      "telephoneparent",
    ];

    const colonnesManquantes = colonnesObligatoires.filter(
      (colonne) => entetes[colonne] === undefined
    );

    if (colonnesManquantes.length > 0) {
      return NextResponse.json(
        {
          message: "Certaines colonnes obligatoires sont absentes.",
          colonnesManquantes,
        },
        { status: 400 }
      );
    }

    let importes = 0;
    const rejets: { ligne: number; erreur: string }[] = [];

    for (let numeroLigne = 2; numeroLigne <= feuille.rowCount; numeroLigne++) {
      const ligne = feuille.getRow(numeroLigne);

      if (ligne.cellCount === 0) continue;

      try {
        const lire = (nom: string) =>
          texteCellule(ligne.getCell(entetes[nom]).value);

        const nom = lire("nom");
        const prenom = lire("prenom");
        const classe = lire("classe");
        const sexeTexte = lire("sexe").toUpperCase();
        const telephoneParent = lire("telephoneparent");

        const dateIndex = entetes["datenaissance"];
        const dateNaissance = dateIndex
          ? convertirDate(ligne.getCell(dateIndex).value)
          : null;

        if (!nom || !prenom || !classe || !sexeTexte || !telephoneParent) {
          throw new Error("Un ou plusieurs champs obligatoires sont vides.");
        }

        if (
          nom.length > 100 ||
          prenom.length > 100 ||
          classe.length > 50 ||
          telephoneParent.length > 30
        ) {
          throw new Error("Un champ dépasse la longueur autorisée.");
        }

        if (!["MASCULIN", "FEMININ", "AUTRE"].includes(sexeTexte)) {
          throw new Error("Sexe invalide : utilisez MASCULIN, FEMININ ou AUTRE.");
        }

        const doublon = await prisma.beneficiaire.findFirst({
          where: {
            nom,
            prenom,
            classe,
            telephoneParent,
            dateNaissance,
          },
          select: { id: true },
        });

        if (doublon) {
          throw new Error("Ce bénéficiaire existe déjà dans la base de données.");
        }

        await prisma.beneficiaire.create({
          data: {
            numeroDossier: `AFK-${Date.now()}-${randomUUID()
              .slice(0, 8)
              .toUpperCase()}`,
            nom,
            prenom,
            classe,
            sexe: sexeTexte as Sexe,
            dateNaissance,
            telephoneParent,
            statut: "ACTIF",
            createurId: verification.utilisateur.id,
          },
        });

        importes++;
      } catch (error) {
        rejets.push({
          ligne: numeroLigne,
          erreur:
            error instanceof Error
              ? error.message
              : "Erreur inconnue lors de l'importation.",
        });
      }
    }

    return NextResponse.json({
      message: "Importation terminée.",
      importes,
      rejetes: rejets.length,
      rejets,
    });
  } catch (error) {
    console.error("Erreur import bénéficiaires :", error);

    return NextResponse.json(
      { message: "Impossible de lire ou d'importer ce fichier." },
      { status: 500 }
    );
  }
}