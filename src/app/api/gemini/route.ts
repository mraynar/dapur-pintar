import { GoogleGenerativeAI, SchemaType, type Schema } from '@google/generative-ai';

export const maxDuration = 60;

const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
const GEMINI_MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash', 'gemini-3.1-flash-lite'];

const recipeSchema: Schema = {
  type: SchemaType.OBJECT,
  properties: {
    recipes: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          id: { type: SchemaType.STRING },
          title: { type: SchemaType.STRING },
          description: { type: SchemaType.STRING },
          prepTime: { type: SchemaType.STRING },
          cookTime: { type: SchemaType.STRING },
          difficulty: { type: SchemaType.STRING },
          calories: { type: SchemaType.INTEGER },
          nutrients: {
            type: SchemaType.OBJECT,
            properties: {
              carbs: { type: SchemaType.STRING },
              protein: { type: SchemaType.STRING },
              fat: { type: SchemaType.STRING },
            },
            required: ["carbs", "protein", "fat"],
          },
          ingredientsNeeded: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
          instructions: { type: SchemaType.ARRAY, items: { type: SchemaType.STRING } },
          isRegionalSpecialty: { type: SchemaType.BOOLEAN },
          regionalContext: { type: SchemaType.STRING },
        },
        required: ["id","title","description","prepTime","cookTime","difficulty","calories","nutrients","ingredientsNeeded","instructions","isRegionalSpecialty","regionalContext"],
      },
    },
  },
  required: ["recipes"],
};

export async function POST(request: Request) {
  try {
    if (!apiKey) {
      return Response.json(
        { error: "GEMINI_API_KEY atau GOOGLE_API_KEY belum dikonfigurasi di server." },
        { status: 500 }
      );
    }

    const genAI = new GoogleGenerativeAI(apiKey);

    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: "Format request body tidak valid." }, { status: 400 });
    }

    const { ingredients, locationContext } = body;

    if (!ingredients || !Array.isArray(ingredients) || ingredients.length === 0) {
      return Response.json({ error: "Parameter 'ingredients' wajib dikirimkan dalam bentuk array string non-kosong." }, { status: 400 });
    }

    if (typeof locationContext !== "string") {
      return Response.json({ error: "Parameter 'locationContext' wajib dikirimkan dalam bentuk string." }, { status: 400 });
    }

    let responseText: string | undefined;
    let lastError: unknown;

    for (const modelName of GEMINI_MODELS) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          systemInstruction: `Anda adalah "DapurPintar", asisten masak AI khas Indonesia. Tugas Anda adalah membantu pengguna dengan menyarankan 3 resep masakan khas Indonesia menggunakan bahan-bahan yang mereka miliki serta menyesuaikannya dengan konteks lokasi daerah mereka. Respon Anda harus selalu mengikuti struktur JSON yang ditentukan.`,
          generationConfig: {
            responseMimeType: 'application/json',
            responseSchema: recipeSchema,
          },
        });

        const result = await model.generateContent(`Bahan-bahan yang tersedia: ${ingredients.join(", ")}. Konteks lokasi/daerah pengguna: ${locationContext}. Berikan 3 rekomendasi resep masakan Indonesia yang lezat, ringkas, dan relevan.`);
        responseText = result.response.candidates?.[0]?.content?.parts?.[0]?.text;
        if (responseText) break;
      } catch (err) {
        lastError = err;
        console.warn(`Model ${modelName} failed in /api/gemini:`, err);
      }
    }

    if (!responseText) {
      const details = lastError instanceof Error ? lastError.message : "Gagal mendapatkan respon dari model.";
      return Response.json({ error: "Server AI sedang sibuk. Silakan coba lagi.", details }, { status: 503 });
    }

    const resultData = JSON.parse(responseText);
    return Response.json(resultData);

  } catch (error: unknown) {
    console.error("Error in /api/gemini:", error);
    const details = error instanceof Error ? error.message : String(error);
    return Response.json({ error: "Terjadi kesalahan internal server.", details }, { status: 500 });
  }
}
