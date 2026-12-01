
import {
  createHmac,
  timingSafeEqual,
} from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../../lib/prisma";
import { getOpenAIClient } from "../../../../../lib/openai";

export const runtime = "nodejs";

const CHAMPS_AUTORISES = [
  "nom",
  "prenom",
  "sexe",
  "dateNaissance",
  "lieuNaissance",
  "age",
  "classe",
  "cycleScolaire",
  "personneAContacter",
  "adresse",
  "telephoneParent",
  "telephoneUrgence",
  "circuit",
] as const;

type ChampAutorise = (typeof CHAMPS_AUTORISES)[number];

type CorrespondanceIA = {
  entete: string;
  champ: ChampAutorise | null;
  confiance: "elevee" | "moyenne" | "faible";
  raison: string;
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
        { message: "La configuration de securite est incorrecte." },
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
            "Acces reserve a un administrateur ou une infirmiere active.",
        },
        { status: 403 }
      ),
    };
  }

  return { ok: true as const, utilisateur };
}

const schemaAnalyse = {
  type: "object",
  additionalProperties: false,
  properties: {
    correspondances: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          entete: {
            type: "string",
          },
          champ: {
            anyOf: [
              {
                type: "string",
                enum: CHAMPS_AUTORISES,
              },
              {
                type: "null",
              },
            ],
          },
          confiance: {
            type: "string",
            enum: ["elevee", "moyenne", "faible"],
          },
          raison: {
            type: "string",
          },
        },
        required: [
          "entete",
          "champ",
          "confiance",
          "raison",
        ],
      },
    },
  },
  required: ["correspondances"],
} as const;

export async function POST(request: NextRequest) {
  try {
    // 1. Verifier les droits de l'utilisateur
    const acces = await verifierAcces(request);

    if (!acces.ok) {
      return acces.response;
    }

    // 2. Lire uniquement les noms des colonnes
    const body = await request.json();

    if (
      !body ||
      !Array.isArray(body.entetes) ||
      body.entetes.length === 0 ||
      body.entetes.length > 100
    ) {
      return NextResponse.json(
        {
          message:
            "Veuillez fournir entre 1 et 100 noms de colonnes.",
        },
        { status: 400 }
      );
    }

    const entetes: string[] = [];

    for (const valeur of body.entetes) {
      if (
        typeof valeur !== "string" ||
        !valeur.trim() ||
        valeur.trim().length > 150
      ) {
        return NextResponse.json(
          {
            message:
              "Un nom de colonne est invalide ou trop long.",
          },
          { status: 400 }
        );
      }

      entetes.push(valeur.trim());
    }

    // Refuser les noms de colonnes identiques
    const entetesNormalisees = entetes.map((entete) =>
      entete.toLocaleLowerCase("fr")
    );

    if (
      new Set(entetesNormalisees).size !== entetes.length
    ) {
      return NextResponse.json(
        {
          message:
            "Le fichier contient des noms de colonnes en double.",
        },
        { status: 400 }
      );
    }

    // 3. Demander a OpenAI de proposer les correspondances
    const openai = getOpenAIClient();

    const reponse = await openai.responses.create({
      model: "gpt-4.1-mini",
  instructions: `
Tu es un assistant spécialisé dans la reconnaissance des colonnes
d'un fichier Excel ou CSV pour le logiciel de gestion sanitaire AFAKA.

Ta mission est de faire correspondre chaque en-tête fourni à un champ
de la liste autorisée.

Champs autorisés :
${CHAMPS_AUTORISES.join(", ")}

Règles de correspondance :

- "nom" correspond au nom du bénéficiaire.
- "prenom" correspond au prénom du bénéficiaire.
- "sexe" correspond au sexe du bénéficiaire.
- "dateNaissance" correspond à la date de naissance.
- "lieuNaissance" correspond au lieu de naissance.
- "age" correspond à l'âge du bénéficiaire.
- "classe" correspond à sa classe scolaire.
- "cycleScolaire" correspond au cycle scolaire.
- "adresse" correspond au quartier ou à l'adresse.
- "telephoneParent" correspond au premier contact téléphonique du parent.
- "circuit" correspond au circuit du bénéficiaire.

Règles supplémentaires :

- Ne confonds jamais le nom et le prénom.
- Ne confonds jamais le premier et le deuxième contact téléphonique.
- Ne confonds pas le lieu de naissance et le quartier.
- Ne devine pas une information sans indice suffisant.
- Ne propose pas de correspondance pour un numéro de dossier ou un statut.
- Donne une confiance élevée, moyenne ou faible.
- Explique brièvement chaque proposition.
- Retourne une correspondance pour chaque en-tête reçu.
- Les champs inconnus doivent avoir champ = null.
`,
      input: [
        {
          role: "user",
          content: JSON.stringify({ entetes }),
        },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "analyse_entetes_afaka",
          strict: true,
          schema: schemaAnalyse,
        },
      },
    });

    // 4. Recuperer et verifier la reponse JSON
    if (!reponse.output_text) {
      return NextResponse.json(
        {
          message:
            "L'analyse IA n'a pas retourne de resultat exploitable.",
        },
        { status: 502 }
      );
    }

    const resultat = JSON.parse(reponse.output_text) as {
      correspondances: CorrespondanceIA[];
    };

    if (!Array.isArray(resultat.correspondances)) {
      throw new Error("Format de reponse IA invalide.");
    }

    // 5. Verifier les correspondances et empecher les doublons
    const champsDejaUtilises = new Set<ChampAutorise>();

    const correspondances = entetes.map((entete) => {
      const proposition = resultat.correspondances.find(
        (item) => item.entete === entete
      );

      if (!proposition) {
        return {
          entete,
          champ: null,
          confiance: "faible" as const,
          raison: "Aucune correspondance proposee.",
        };
      }

      const champValide =
        proposition.champ !== null &&
        CHAMPS_AUTORISES.includes(proposition.champ);

      if (
        !champValide ||
        champsDejaUtilises.has(proposition.champ as ChampAutorise)
      ) {
        return {
          entete,
          champ: null,
          confiance: "faible" as const,
          raison: "Correspondance absente, invalide ou deja utilisee.",
        };
      }

      champsDejaUtilises.add(proposition.champ as ChampAutorise);

      return {
        entete,
        champ: proposition.champ,
        confiance: proposition.confiance,
        raison: proposition.raison,
      };
    });

    // 6. Signaler les champs obligatoires non reconnus
   const champsObligatoires: ChampAutorise[] = [
  "nom",
  "prenom",
  "classe",
  "sexe",
  "telephoneParent",
];

    const champsObligatoiresManquants =
      champsObligatoires.filter(
        (champ) => !champsDejaUtilises.has(champ)
      );

    return NextResponse.json({
      succes: true,
      correspondances,
      champsObligatoiresManquants,
      message:
        "Analyse terminee. Verifiez les correspondances avant toute importation.",
    });
  } catch (erreur) {
    console.error("Erreur analyse des entetes :", erreur);

    return NextResponse.json(
      {
        message:
          "Une erreur est survenue pendant l'analyse des colonnes.",
      },
      { status: 500 }
    );
  }
}