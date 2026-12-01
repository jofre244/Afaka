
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

const TAILLE_MAX = 5 * 1024 * 1024;
const NOMBRE_MAX_LIGNES = 10000;

type Sexe = "MASCULIN" | "FEMININ" | "AUTRE";

const CHAMPS_IMPORTABLES = [
  "nom",
  "prenom",
  "classe",
  "sexe",
  "telephoneParent",
  "dateNaissance",
] as const;

type ChampImportable = (typeof CHAMPS_IMPORTABLES)[number];

type Correspondance = {
  index: number;
  champ: ChampImportable;
};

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

    return {
      id: donnees.id,
      email: donnees.email,
    };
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
        {
          message:
            "Accès réservé à un administrateur ou une infirmière active.",
        },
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
      throw new Error(
        "Format de date invalide. Utilisez JJ/MM/AAAA ou AAAA-MM-JJ."
      );
    }
  }

  const date = new Date(`${dateTexte}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== dateTexte
  ) {
    throw new Error("Date de naissance invalide.");
  }

  const aujourdHui = new Date();
  aujourdHui.setUTCHours(0, 0, 0, 0);

  if (date > aujourdHui) {
    throw new Error("La date de naissance ne peut pas être dans le futur.");
  }

  return date;
}

function champAutorise(valeur: unknown): valeur is ChampImportable {
  return (
    typeof valeur === "string" &&
    CHAMPS_IMPORTABLES.includes(valeur as ChampImportable)
  );
}

function valeurOptionnelle(
  lire: (champ: ChampImportable) => string,
  champ: ChampImportable
): string | null {
  const valeur = lire(champ);
  return valeur || null;
}

export async function POST(request: NextRequest) {
  try {
    // 1. Vérifier les droits d'accès
    const acces = await verifierAcces(request);

    if (!acces.ok) {
      return acces.response;
    }

    // 2. Récupérer le fichier et les correspondances
    const formulaire = await request.formData();

    const fichier = formulaire.get("fichier");
    const correspondancesTexte = formulaire.get("correspondances");

    if (!fichier || typeof fichier === "string") {
      return NextResponse.json(
        { message: "Veuillez sélectionner un fichier Excel ou CSV." },
        { status: 400 }
      );
    }

    if (
      typeof correspondancesTexte !== "string" ||
      !correspondancesTexte.trim()
    ) {
      return NextResponse.json(
        { message: "Les correspondances des colonnes sont manquantes." },
        { status: 400 }
      );
    }

    // 3. Vérifier le format et la taille
    const extension = fichier.name
      .split(".")
      .pop()
      ?.toLowerCase();

    if (!["xlsx", "csv"].includes(extension || "")) {
      return NextResponse.json(
        { message: "Format accepté : Excel (.xlsx) ou CSV (.csv)." },
        { status: 400 }
      );
    }

    if (fichier.size === 0 || fichier.size > TAILLE_MAX) {
      return NextResponse.json(
        { message: "Le fichier est vide ou dépasse la limite de 5 Mo." },
        { status: 400 }
      );
    }

    // 4. Lire les correspondances envoyées par l'interface
    let correspondancesBrutes: unknown;

    try {
      correspondancesBrutes = JSON.parse(correspondancesTexte);
    } catch {
      return NextResponse.json(
        { message: "Les correspondances reçues sont invalides." },
        { status: 400 }
      );
    }

    if (
      !Array.isArray(correspondancesBrutes) ||
      correspondancesBrutes.length === 0 ||
      correspondancesBrutes.length > 100
    ) {
      return NextResponse.json(
        { message: "La liste des correspondances est invalide." },
        { status: 400 }
      );
    }

    const correspondances: Correspondance[] = [];
    const champsUtilises = new Set<ChampImportable>();
    const indexUtilises = new Set<number>();

    for (const element of correspondancesBrutes) {
      if (
        typeof element !== "object" ||
        element === null ||
        !("index" in element) ||
        !("champ" in element)
      ) {
        return NextResponse.json(
          { message: "Une correspondance est mal formée." },
          { status: 400 }
        );
      }

      const index = element.index;
      const champ = element.champ;

      if (
        typeof index !== "number" ||
        !Number.isInteger(index) ||
        index < 1 ||
        !champAutorise(champ)
      ) {
        return NextResponse.json(
          { message: "Une correspondance contient un champ ou un index invalide." },
          { status: 400 }
        );
      }

      if (champsUtilises.has(champ)) {
        return NextResponse.json(
          { message: `Le champ "${champ}" est utilisé plusieurs fois.` },
          { status: 400 }
        );
      }

      if (indexUtilises.has(index)) {
        return NextResponse.json(
          { message: "Une colonne du fichier est utilisée plusieurs fois." },
          { status: 400 }
        );
      }

      champsUtilises.add(champ);
      indexUtilises.add(index);
      correspondances.push({ index, champ });
    }

   // 5. Vérifier les six champs obligatoires
  const champsObligatoires: ChampImportable[] = [
  "nom",
  "prenom",
  "classe",
  "sexe",
  "telephoneParent",
  "dateNaissance",
];

    const champsManquants = champsObligatoires.filter(
      (champ) => !champsUtilises.has(champ)
    );

    if (champsManquants.length > 0) {
      return NextResponse.json(
        {
          message:
            "Certains champs obligatoires ne sont pas associés.",
          champsObligatoiresManquants: champsManquants,
        },
        { status: 400 }
      );
    }

    // 6. Lire le fichier
    const buffer = Buffer.from(await fichier.arrayBuffer());
    const workbook = new ExcelJS.Workbook();

    if (extension === "xlsx") {
      await workbook.xlsx.load(
        buffer as unknown as Parameters<typeof workbook.xlsx.load>[0]
      );
    } else {
      await workbook.csv.read(Readable.from([buffer]));
    }

   const feuille = workbook.worksheets[0];
const NUMERO_LIGNE_ENTETES = 1;

if (!feuille || feuille.rowCount <= NUMERO_LIGNE_ENTETES) {
  return NextResponse.json(
    {
      message: "Le fichier ne contient aucune ligne de bénéficiaires à importer.",
    },
    { status: 400 }
  );
}

if (feuille.rowCount - NUMERO_LIGNE_ENTETES > NOMBRE_MAX_LIGNES) {
  return NextResponse.json(
    {
      message: "Le fichier dépasse la limite de 10 000 bénéficiaires par importation.",
    },
    { status: 400 }
  );
}

// 7. Vérifier les vrais en-têtes du fichier
const ligneEntetes = feuille.getRow(NUMERO_LIGNE_ENTETES);
const nombreColonnes = ligneEntetes.cellCount;

if (nombreColonnes === 0 || nombreColonnes > 100) {
  return NextResponse.json(
    { message: "Le fichier doit contenir entre 1 et 100 colonnes." },
    { status: 400 }
  );
}

const entetesNormalisees: string[] = [];
const indexColonnesValides = new Set<number>();

for (let index = 1; index <= nombreColonnes; index++) {
  const entete = texteCellule(
    ligneEntetes.getCell(index).value
  );

  // Ignorer les colonnes sans en-tête
  if (!entete) {
    continue;
  }

  if (entete.length > 150) {
    return NextResponse.json(
      {
        message: `L'en-tête de la colonne ${index} est trop long.`,
      },
      { status: 400 }
    );
  }

  entetesNormalisees.push(normaliserEntete(entete));
  indexColonnesValides.add(index);
}

if (entetesNormalisees.length === 0) {
  return NextResponse.json(
    { message: "Aucun en-tête valide n'a été trouvé." },
    { status: 400 }
  );
}

    // Détecter automatiquement la deuxième colonne de téléphone.
    // Elle sert uniquement de remplacement si le premier numéro est vide.

    let indexTelephoneSecondaire: number | null = null;

    for (let index = 1; index <= nombreColonnes; index++) {
      const entete = normaliserEntete(
        texteCellule(ligneEntetes.getCell(index).value)
      );

      if (
        [
          "contacttelephonique2",
          "contacttelephone2",
          "telephone2",
          "telephoneparent2",
          "tel2",
        ].includes(entete)
      ) {
        indexTelephoneSecondaire = index;
        break;
      }
    }

 // 8. Préparer la lecture des valeurs selon les correspondances validées
const indexParChamp = new Map<ChampImportable, number>();

for (const correspondance of correspondances) {
  if (!indexColonnesValides.has(correspondance.index)) {
    return NextResponse.json(
      {
        message:
          "Une correspondance désigne une colonne absente ou vide du fichier.",
      },
      { status: 400 }
    );
  }

  indexParChamp.set(
    correspondance.champ,
    correspondance.index
  );
}

    const importes: number[] = [];
    const rejets: { ligne: number; erreur: string }[] = [];

    // 9. Importer les bénéficiaires ligne par ligne
    for (
      let numeroLigne = NUMERO_LIGNE_ENTETES + 1;
      numeroLigne <= feuille.rowCount;
      numeroLigne++
    ) {
      const ligne = feuille.getRow(numeroLigne);

      const lire = (champ: ChampImportable): string => {
        const index = indexParChamp.get(champ);

        if (!index) return "";

        return texteCellule(ligne.getCell(index).value);
      };

      // Ignorer les lignes entièrement vides parmi les colonnes associées
      const ligneVide = correspondances.every(
        (correspondance) =>
          texteCellule(
            ligne.getCell(correspondance.index).value
          ) === ""
      );

      if (ligneVide) continue;

      try {
        const nom = lire("nom");
        const prenom = lire("prenom");
        const classe = lire("classe");
        const sexeTexte = lire("sexe")
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .trim()
  .toUpperCase();
        const telephonePremier = lire("telephoneParent");

const telephoneSecondaire = indexTelephoneSecondaire
  ? texteCellule(
      ligne.getCell(indexTelephoneSecondaire).value
    )
  : "";

const telephoneParent =
  telephonePremier || telephoneSecondaire || null;

            if (
          !nom ||
          !prenom ||
          !classe ||
          !sexeTexte
        ) {
          throw new Error(
            "Un ou plusieurs champs obligatoires sont vides."
          );
        }

        if (
          nom.length > 100 ||
          prenom.length > 100 ||
          classe.length > 50 ||
         (telephoneParent?.length ?? 0) > 30
        ) {
          throw new Error(
            "Un champ obligatoire dépasse la longueur autorisée."
          );
        }

        if (
          !["MASCULIN", "FEMININ", "AUTRE"].includes(sexeTexte)
        ) {
          throw new Error(
            "Sexe invalide : utilisez MASCULIN, FEMININ ou AUTRE."
          );
        }

const dateIndex = indexParChamp.get("dateNaissance");

const dateNaissance = dateIndex
  ? convertirDate(ligne.getCell(dateIndex).value)
  : null;

        // Vérifier les doublons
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
          throw new Error(
            "Ce bénéficiaire existe déjà dans la base de données."
          );
        }

        // Créer le bénéficiaire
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
    createurId: acces.utilisateur.id,
  },
});

        importes.push(numeroLigne);
      } catch (erreur) {
        rejets.push({
          ligne: numeroLigne,
          erreur:
            erreur instanceof Error
              ? erreur.message
              : "Erreur inconnue lors de l'importation.",
        });
      }
    }

    // 10. Retourner le bilan
    return NextResponse.json({
      succes: true,
      message: "Importation terminée.",
      importes: importes.length,
      rejetes: rejets.length,
      rejets,
    });
  } catch (erreur) {
    console.error("Erreur confirmation import bénéficiaires :", erreur);

    return NextResponse.json(
      {
        message:
          "Impossible de confirmer l'importation de ce fichier.",
      },
      { status: 500 }
    );
  }
}