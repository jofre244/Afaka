
import OpenAI from "openai";

let client: OpenAI | null = null;

export function getOpenAIClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error(
      "La clé API OpenAI est absente. Vérifiez le fichier .env.local."
    );
  }

  if (!client) {
    client = new OpenAI({
      apiKey,
    });
  }

  return client;
}